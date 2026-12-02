from decimal import Decimal

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.models.service import Service
from app.models.user import User


def test_admin_can_create_update_and_soft_delete_service(
    client: TestClient,
    admin_headers: dict[str, str],
    customer_headers: dict[str, str],
) -> None:
    create_resp = client.post(
        "/api/v1/services",
        headers=admin_headers,
        json={
            "name": "Deep Kitchen Degreasing",
            "description": "Complete kitchen hood, stove, and tile degreasing service.",
            "category": "Home Cleaning",
            "price": 149.50,
            "duration_minutes": 120,
            "is_available": True,
        },
    )
    assert create_resp.status_code == 201
    created = create_resp.json()
    service_id = created["id"]
    assert created["name"] == "Deep Kitchen Degreasing"
    assert created["is_active"] is True

    # Customer can view active service
    get_resp = client.get(f"/api/v1/services/{service_id}", headers=customer_headers)
    assert get_resp.status_code == 200
    assert get_resp.json()["id"] == service_id

    # Admin updates price and availability
    patch_resp = client.patch(
        f"/api/v1/services/{service_id}",
        headers=admin_headers,
        json={"price": 159.00, "is_available": False},
    )
    assert patch_resp.status_code == 200
    assert Decimal(patch_resp.json()["price"]) == Decimal("159.00")
    assert patch_resp.json()["is_available"] is False

    # Admin soft-deletes service
    delete_resp = client.delete(f"/api/v1/services/{service_id}", headers=admin_headers)
    assert delete_resp.status_code == 204

    # Customer can no longer see soft-deleted service
    customer_after = client.get(f"/api/v1/services/{service_id}", headers=customer_headers)
    assert customer_after.status_code == 404

    # Admin still sees inactive service when include_inactive=true
    admin_list = client.get(
        "/api/v1/services",
        headers=admin_headers,
        params={"include_inactive": True},
    )
    assert admin_list.status_code == 200
    assert any(item["id"] == service_id and item["is_active"] is False for item in admin_list.json()["items"])


def test_customer_cannot_mutate_services_or_list_users(
    client: TestClient,
    customer_headers: dict[str, str],
) -> None:
    create_resp = client.post(
        "/api/v1/services",
        headers=customer_headers,
        json={
            "name": "Unauthorized Service",
            "description": "Should be rejected for non-admin user.",
            "category": "Plumbing",
            "price": 50.0,
            "duration_minutes": 30,
        },
    )
    assert create_resp.status_code == 403
    assert create_resp.json()["error"]["code"] == "ADMIN_REQUIRED"

    users_resp = client.get("/api/v1/users", headers=customer_headers)
    assert users_resp.status_code == 403
    assert users_resp.json()["error"]["code"] == "ADMIN_REQUIRED"


def test_service_search_filter_sort_and_pagination(
    client: TestClient,
    db_session: Session,
    customer_headers: dict[str, str],
) -> None:
    services = [
        Service(
            name="Budget Pipe Fix",
            description="Quick sink pipe tightening",
            category="Plumbing",
            price=Decimal("40.00"),
            duration_minutes=45,
            is_available=True,
            is_active=True,
        ),
        Service(
            name="Premium Plumbing Overhaul",
            description="Full pipe replacement",
            category="Plumbing",
            price=Decimal("220.00"),
            duration_minutes=180,
            is_available=False,
            is_active=True,
        ),
        Service(
            name="Retired Plumbing Check",
            description="Old inactive service",
            category="Plumbing",
            price=Decimal("25.00"),
            duration_minutes=30,
            is_available=False,
            is_active=False,
        ),
        Service(
            name="Wi-Fi Mesh Optimization",
            description="Router configuration and signal boost",
            category="IT Support",
            price=Decimal("75.00"),
            duration_minutes=60,
            is_available=True,
            is_active=True,
        ),
    ]
    db_session.add_all(services)
    db_session.commit()

    # Customer cannot bypass include_inactive
    resp = client.get(
        "/api/v1/services",
        headers=customer_headers,
        params={
            "category": "Plumbing",
            "include_inactive": True,
            "sort_by": "price",
            "sort_order": "asc",
        },
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body["total"] == 2
    assert [item["name"] for item in body["items"]] == ["Budget Pipe Fix", "Premium Plumbing Overhaul"]

    # Availability + search filter
    avail_resp = client.get(
        "/api/v1/services",
        headers=customer_headers,
        params={"is_available": True, "search": "Router"},
    )
    assert avail_resp.status_code == 200
    assert avail_resp.json()["total"] == 1
    assert avail_resp.json()["items"][0]["name"] == "Wi-Fi Mesh Optimization"


def test_admin_can_list_and_filter_users(
    client: TestClient,
    admin_headers: dict[str, str],
    customer_user: User,
    admin_user: User,
) -> None:
    resp = client.get(
        "/api/v1/users",
        headers=admin_headers,
        params={"role": "CUSTOMER", "search": customer_user.email},
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body["total"] == 1
    assert body["items"][0]["id"] == str(customer_user.id)
    assert "hashed_password" not in body["items"][0]
