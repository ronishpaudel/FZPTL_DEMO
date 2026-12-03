from datetime import timedelta

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.security import create_access_token, hash_password
from app.models.enums import UserRole
from app.models.user import User


def test_register_customer_success_and_prevents_role_escalation(client: TestClient) -> None:
    response = client.post(
        "/api/v1/auth/register",
        json={
            "email": "Alice.Smith@Example.com",
            "full_name": "Alice Smith",
            "password": "StrongPassword123",
            "role": "ADMIN",  # Must be ignored; public registration always forces CUSTOMER
        },
    )
    assert response.status_code == 201
    data = response.json()
    assert data["token_type"] == "bearer"
    assert isinstance(data["access_token"], str) and len(data["access_token"]) > 20
    assert data["user"]["email"] == "alice.smith@example.com"
    assert data["user"]["role"] == "CUSTOMER"
    assert "hashed_password" not in data["user"]


def test_register_duplicate_email_returns_409(client: TestClient, customer_user: User) -> None:
    response = client.post(
        "/api/v1/auth/register",
        json={
            "email": customer_user.email.upper(),
            "full_name": "Duplicate User",
            "password": "StrongPassword123",
        },
    )
    assert response.status_code == 409
    assert response.json()["error"]["code"] == "EMAIL_ALREADY_EXISTS"


def test_register_validation_error_uses_standard_envelope(client: TestClient) -> None:
    response = client.post(
        "/api/v1/auth/register",
        json={
            "email": "not-an-email",
            "full_name": "A",
            "password": "123",
        },
    )
    assert response.status_code == 422
    body = response.json()
    assert body["error"]["code"] == "VALIDATION_ERROR"
    assert isinstance(body["error"]["details"], list)


def test_login_success_and_wrong_password(client: TestClient, customer_user: User) -> None:
    ok_resp = client.post(
        "/api/v1/auth/login",
        json={"email": customer_user.email, "password": "Password123!"},
    )
    assert ok_resp.status_code == 200
    assert ok_resp.json()["user"]["id"] == str(customer_user.id)

    bad_resp = client.post(
        "/api/v1/auth/login",
        json={"email": customer_user.email, "password": "WrongPassword!"},
    )
    assert bad_resp.status_code == 401
    assert bad_resp.json()["error"]["code"] == "INVALID_CREDENTIALS"


def test_me_requires_valid_non_expired_token(
    client: TestClient,
    customer_user: User,
    customer_headers: dict[str, str],
) -> None:
    me_resp = client.get("/api/v1/auth/me", headers=customer_headers)
    assert me_resp.status_code == 200
    assert me_resp.json()["email"] == customer_user.email

    missing_resp = client.get("/api/v1/auth/me")
    assert missing_resp.status_code == 401
    assert missing_resp.json()["error"]["code"] == "UNAUTHORIZED"

    tampered_resp = client.get("/api/v1/auth/me", headers={"Authorization": "Bearer invalid.jwt.token"})
    assert tampered_resp.status_code == 401
    assert tampered_resp.json()["error"]["code"] == "INVALID_TOKEN"

    expired_token = create_access_token(
        subject=str(customer_user.id),
        role=customer_user.role.value,
        expires_delta=timedelta(seconds=-10),
    )
    expired_resp = client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {expired_token}"})
    assert expired_resp.status_code == 401
    assert expired_resp.json()["error"]["code"] == "TOKEN_EXPIRED"


def test_inactive_user_cannot_login_or_access_me(client: TestClient, db_session: Session) -> None:
    inactive = User(
        email="inactive@fzptl.com",
        full_name="Inactive User",
        hashed_password=hash_password("Password123!"),
        role=UserRole.CUSTOMER,
        is_active=False,
    )
    db_session.add(inactive)
    db_session.commit()

    login_resp = client.post(
        "/api/v1/auth/login",
        json={"email": "inactive@fzptl.com", "password": "Password123!"},
    )
    assert login_resp.status_code == 403
    assert login_resp.json()["error"]["code"] == "ACCOUNT_INACTIVE"

    token = create_access_token(subject=str(inactive.id), role=inactive.role.value)
    me_resp = client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me_resp.status_code == 403
    assert me_resp.json()["error"]["code"] == "ACCOUNT_INACTIVE"


def test_login_rate_limit_blocks_excessive_attempts(client: TestClient, customer_user: User) -> None:
    for _ in range(settings.AUTH_RATE_LIMIT_MAX_ATTEMPTS):
        resp = client.post(
            "/api/v1/auth/login",
            json={"email": customer_user.email, "password": "WrongPassword!"},
        )
        assert resp.status_code == 401

    limited_resp = client.post(
        "/api/v1/auth/login",
        json={"email": customer_user.email, "password": "WrongPassword!"},
    )
    assert limited_resp.status_code == 429
    body = limited_resp.json()
    assert body["error"]["code"] == "RATE_LIMIT_EXCEEDED"
    assert "Retry-After" in limited_resp.headers
