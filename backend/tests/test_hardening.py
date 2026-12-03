from datetime import datetime, timedelta, timezone
from decimal import Decimal

from fastapi.testclient import TestClient
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.cache import ServiceCache
from app.core.config import Settings, settings
from app.core.security import create_access_token, hash_password
from app.db.seed import SAMPLE_SERVICES, seed_database
from app.models.enums import UserRole
from app.models.service import Service
from app.models.user import User


def _future_dt(hours: int = 24) -> datetime:
    return (datetime.now(timezone.utc) + timedelta(hours=hours)).replace(microsecond=0)


def test_seed_database_is_idempotent(db_session: Session) -> None:
    seed_database(db_session)
    seed_database(db_session)

    user_count = int(db_session.scalar(select(func.count(User.id))) or 0)
    service_count = int(db_session.scalar(select(func.count(Service.id))) or 0)
    assert user_count == 2
    assert service_count == len(SAMPLE_SERVICES)


def test_service_validation_and_categories_visibility(
    client: TestClient,
    db_session: Session,
    admin_headers: dict[str, str],
    customer_headers: dict[str, str],
) -> None:
    # Negative price and zero duration fail 422 with standard error envelope
    bad_svc = client.post(
        "/api/v1/services",
        headers=admin_headers,
        json={
            "name": "Invalid Service",
            "description": "Should fail price and duration checks.",
            "category": "Plumbing",
            "price": -10,
            "duration_minutes": 0,
        },
    )
    assert bad_svc.status_code == 422
    assert bad_svc.json()["error"]["code"] == "VALIDATION_ERROR"

    # min_price > max_price fails with 400 INVALID_PRICE_RANGE
    bad_range = client.get(
        "/api/v1/services",
        headers=customer_headers,
        params={"min_price": 200, "max_price": 50},
    )
    assert bad_range.status_code == 400
    assert bad_range.json()["error"]["code"] == "INVALID_PRICE_RANGE"

    # Categories hide inactive-only categories from customers
    db_session.add_all(
        [
            Service(
                name="Active Cleaning",
                description="Active cleaning service",
                category="Cleaning",
                price=Decimal("80.00"),
                duration_minutes=60,
                is_available=True,
                is_active=True,
            ),
            Service(
                name="Archived Painting",
                description="Retired painting service",
                category="Painting",
                price=Decimal("150.00"),
                duration_minutes=120,
                is_available=False,
                is_active=False,
            ),
        ]
    )
    db_session.commit()

    cust_cats = client.get("/api/v1/services/categories", headers=customer_headers)
    assert cust_cats.status_code == 200
    assert cust_cats.json() == ["Cleaning"]

    admin_cats = client.get("/api/v1/services/categories", headers=admin_headers)
    assert admin_cats.status_code == 200
    assert admin_cats.json() == ["Cleaning", "Painting"]


def test_customer_cancel_confirmed_and_admin_filters_and_isolation(
    client: TestClient,
    db_session: Session,
    customer_user: User,
    customer_headers: dict[str, str],
    admin_headers: dict[str, str],
) -> None:
    svc = Service(
        name="HVAC Tune-up",
        description="Full seasonal HVAC inspection",
        category="HVAC",
        price=Decimal("95.00"),
        duration_minutes=60,
        is_available=True,
        is_active=True,
    )
    second_customer = User(
        email="second.customer@fzptl.com",
        full_name="Second Customer",
        hashed_password=hash_password("Password123!"),
        role=UserRole.CUSTOMER,
        is_active=True,
    )
    db_session.add_all([svc, second_customer])
    db_session.commit()
    db_session.refresh(svc)
    db_session.refresh(second_customer)

    second_headers = {
        "Authorization": f"Bearer {create_access_token(subject=str(second_customer.id), role='CUSTOMER')}"
    }

    t1 = _future_dt(hours=24)
    t2 = _future_dt(hours=48)
    t3 = _future_dt(hours=72)

    b1 = client.post(
        "/api/v1/bookings",
        headers=customer_headers,
        json={"service_id": str(svc.id), "scheduled_at": t1.isoformat()},
    ).json()
    b2 = client.post(
        "/api/v1/bookings",
        headers=customer_headers,
        json={"service_id": str(svc.id), "scheduled_at": t2.isoformat()},
    ).json()
    b3 = client.post(
        "/api/v1/bookings",
        headers=second_headers,
        json={"service_id": str(svc.id), "scheduled_at": t3.isoformat()},
    ).json()

    # Admin confirms b1, then customer cancels CONFIRMED booking with reason
    assert (
        client.patch(
            f"/api/v1/admin/bookings/{b1['id']}/status",
            headers=admin_headers,
            json={"status": "CONFIRMED"},
        ).status_code
        == 200
    )
    cust_cancel = client.patch(
        f"/api/v1/bookings/{b1['id']}/cancel",
        headers=customer_headers,
        json={"cancellation_reason": "Schedule changed"},
    )
    assert cust_cancel.status_code == 200
    assert cust_cancel.json()["status"] == "CANCELLED"
    assert cust_cancel.json()["cancellation_reason"] == "Schedule changed"

    # Cancelled booking cannot be reopened by Admin
    reopen = client.patch(
        f"/api/v1/admin/bookings/{b1['id']}/status",
        headers=admin_headers,
        json={"status": "CONFIRMED"},
    )
    assert reopen.status_code == 409
    assert reopen.json()["error"]["code"] == "INVALID_STATUS_TRANSITION"

    # Admin cancels b2 directly
    admin_cancel = client.patch(
        f"/api/v1/admin/bookings/{b2['id']}/status",
        headers=admin_headers,
        json={"status": "CANCELLED", "cancellation_reason": "Technician unavailable"},
    )
    assert admin_cancel.status_code == 200
    assert admin_cancel.json()["cancellation_reason"] == "Technician unavailable"

    # Customer /bookings/me is strictly isolated to own bookings (only b1 & b2, never b3)
    my_page = client.get("/api/v1/bookings/me", headers=customer_headers, params={"page_size": 10})
    assert my_page.status_code == 200
    my_ids = {item["id"] for item in my_page.json()["items"]}
    assert my_ids == {b1["id"], b2["id"]}
    assert b3["id"] not in my_ids

    # Admin can view any customer's booking details
    admin_view = client.get(f"/api/v1/bookings/{b3['id']}", headers=admin_headers)
    assert admin_view.status_code == 200
    assert admin_view.json()["customer"]["email"] == second_customer.email

    # Admin filters by status + date range
    filtered = client.get(
        "/api/v1/admin/bookings",
        headers=admin_headers,
        params={
            "status": "PENDING",
            "date_from": (t3 - timedelta(hours=1)).isoformat(),
            "date_to": (t3 + timedelta(hours=1)).isoformat(),
        },
    )
    assert filtered.status_code == 200
    assert filtered.json()["total"] == 1
    assert filtered.json()["items"][0]["id"] == b3["id"]

    # Pagination boundary check across all 3 admin bookings
    p1 = client.get("/api/v1/admin/bookings", headers=admin_headers, params={"page": 1, "page_size": 2})
    p2 = client.get("/api/v1/admin/bookings", headers=admin_headers, params={"page": 2, "page_size": 2})
    assert p1.status_code == 200 and p2.status_code == 200
    assert p1.json()["total"] == 3
    assert p1.json()["total_pages"] == 2
    assert len(p1.json()["items"]) == 2
    assert len(p2.json()["items"]) == 1


def test_booking_rejects_naive_timestamp(
    client: TestClient,
    db_session: Session,
    customer_headers: dict[str, str],
) -> None:
    svc = Service(
        name="Timezone Check Service",
        description="Checks UTC validation",
        category="IT Support",
        price=Decimal("50.00"),
        duration_minutes=30,
        is_available=True,
        is_active=True,
    )
    db_session.add(svc)
    db_session.commit()
    db_session.refresh(svc)

    naive_iso = (datetime.now() + timedelta(days=1)).replace(microsecond=0).isoformat()
    resp = client.post(
        "/api/v1/bookings",
        headers=customer_headers,
        json={"service_id": str(svc.id), "scheduled_at": naive_iso},
    )
    assert resp.status_code == 422
    assert resp.json()["error"]["code"] == "VALIDATION_ERROR"


def test_redis_cache_degrades_gracefully_when_unavailable(monkeypatch) -> None:
    monkeypatch.setattr(settings, "REDIS_ENABLED", True)
    monkeypatch.setattr(settings, "REDIS_URL", "redis://127.0.0.1:6399/0")
    cache = ServiceCache()

    key = cache.build_list_key({"page": 1})
    assert key.startswith("fzptl:services:v1:")
    assert cache.get_json(key) is None
    cache.set_json(key, {"items": []}, ttl_seconds=10)
    cache.invalidate_services()


def test_settings_normalizes_cloud_database_urls() -> None:
    assert Settings.normalize_database_url("postgres://u:p@host/db") == "postgresql+psycopg://u:p@host/db"
    assert Settings.normalize_database_url("postgresql://u:p@host/db") == "postgresql+psycopg://u:p@host/db"
    assert Settings.normalize_database_url("postgresql+psycopg://u:p@host/db") == "postgresql+psycopg://u:p@host/db"


def test_service_catalog_caching_hit_and_invalidation(
    client: TestClient,
    admin_headers: dict[str, str],
    customer_headers: dict[str, str],
) -> None:
    created = client.post(
        "/api/v1/services",
        headers=admin_headers,
        json={
            "name": "Cached Service",
            "description": "Service used to verify cache hit and invalidation.",
            "category": "Caching",
            "price": 100.00,
            "duration_minutes": 60,
        },
    ).json()
    svc_id = created["id"]

    # First read -> MISS, second read -> HIT
    list_miss = client.get("/api/v1/services", headers=customer_headers)
    assert list_miss.status_code == 200
    assert list_miss.headers.get("X-Cache") == "MISS"

    list_hit = client.get("/api/v1/services", headers=customer_headers)
    assert list_hit.status_code == 200
    assert list_hit.headers.get("X-Cache") == "HIT"

    detail_miss = client.get(f"/api/v1/services/{svc_id}", headers=customer_headers)
    assert detail_miss.headers.get("X-Cache") == "MISS"
    detail_hit = client.get(f"/api/v1/services/{svc_id}", headers=customer_headers)
    assert detail_hit.headers.get("X-Cache") == "HIT"

    cats_miss = client.get("/api/v1/services/categories", headers=customer_headers)
    assert cats_miss.headers.get("X-Cache") == "MISS"
    cats_hit = client.get("/api/v1/services/categories", headers=customer_headers)
    assert cats_hit.headers.get("X-Cache") == "HIT"

    # Admin update invalidates all service caches
    patch_resp = client.patch(
        f"/api/v1/services/{svc_id}",
        headers=admin_headers,
        json={"price": 125.00},
    )
    assert patch_resp.status_code == 200

    list_after = client.get("/api/v1/services", headers=customer_headers)
    assert list_after.headers.get("X-Cache") == "MISS"
    assert Decimal(list_after.json()["items"][0]["price"]) == Decimal("125.00")

    detail_after = client.get(f"/api/v1/services/{svc_id}", headers=customer_headers)
    assert detail_after.headers.get("X-Cache") == "MISS"
    assert Decimal(detail_after.json()["price"]) == Decimal("125.00")
