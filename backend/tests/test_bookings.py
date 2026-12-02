from datetime import datetime, timedelta, timezone
from decimal import Decimal
import uuid

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.core.security import create_access_token, hash_password
from app.models.enums import BookingStatus, UserRole
from app.models.service import Service
from app.models.user import User


def _future_iso(hours: int = 24, minutes: int = 0) -> str:
    dt = datetime.now(timezone.utc) + timedelta(hours=hours, minutes=minutes)
    return dt.replace(microsecond=0).isoformat()


def _create_sample_service(
    db_session: Session,
    *,
    is_available: bool = True,
    is_active: bool = True,
    duration_minutes: int = 60,
    price: Decimal = Decimal("100.00"),
) -> Service:
    service = Service(
        name="Standard Inspection",
        description="On-site inspection and diagnostic report.",
        category="Diagnostics",
        price=price,
        duration_minutes=duration_minutes,
        is_available=is_available,
        is_active=is_active,
    )
    db_session.add(service)
    db_session.commit()
    db_session.refresh(service)
    return service


def test_booking_creation_snapshots_price_and_rejects_past_or_unavailable(
    client: TestClient,
    db_session: Session,
    customer_headers: dict[str, str],
    admin_headers: dict[str, str],
) -> None:
    active_svc = _create_sample_service(db_session, price=Decimal("125.50"))
    unavailable_svc = _create_sample_service(db_session, is_available=False)
    inactive_svc = _create_sample_service(db_session, is_active=False)

    # Past booking rejected
    past_resp = client.post(
        "/api/v1/bookings",
        headers=customer_headers,
        json={"service_id": str(active_svc.id), "scheduled_at": _future_iso(hours=-2)},
    )
    assert past_resp.status_code == 400
    assert past_resp.json()["error"]["code"] == "INVALID_SCHEDULE_TIME"

    # Unavailable service rejected
    unavail_resp = client.post(
        "/api/v1/bookings",
        headers=customer_headers,
        json={"service_id": str(unavailable_svc.id), "scheduled_at": _future_iso(hours=10)},
    )
    assert unavail_resp.status_code == 400
    assert unavail_resp.json()["error"]["code"] == "SERVICE_UNAVAILABLE"

    # Inactive service rejected
    inact_resp = client.post(
        "/api/v1/bookings",
        headers=customer_headers,
        json={"service_id": str(inactive_svc.id), "scheduled_at": _future_iso(hours=10)},
    )
    assert inact_resp.status_code == 404

    # Happy path creates PENDING booking with price snapshot
    ok_resp = client.post(
        "/api/v1/bookings",
        headers=customer_headers,
        json={
            "service_id": str(active_svc.id),
            "scheduled_at": _future_iso(hours=24),
            "notes": "Ring doorbell twice.",
        },
    )
    assert ok_resp.status_code == 201
    booking = ok_resp.json()
    assert booking["status"] == "PENDING"
    assert Decimal(booking["total_price"]) == Decimal("125.50")

    # Updating service price later does not alter existing booking total_price
    client.patch(
        f"/api/v1/services/{active_svc.id}",
        headers=admin_headers,
        json={"price": 200.00},
    )
    fetched = client.get(f"/api/v1/bookings/{booking['id']}", headers=customer_headers)
    assert fetched.status_code == 200
    assert Decimal(fetched.json()["total_price"]) == Decimal("125.50")


def test_overlapping_slots_prevented_and_cancelled_slot_can_be_rebooked(
    client: TestClient,
    db_session: Session,
    customer_headers: dict[str, str],
) -> None:
    svc = _create_sample_service(db_session, duration_minutes=60)
    slot_start = datetime.now(timezone.utc).replace(second=0, microsecond=0) + timedelta(hours=30)

    first = client.post(
        "/api/v1/bookings",
        headers=customer_headers,
        json={"service_id": str(svc.id), "scheduled_at": slot_start.isoformat()},
    )
    assert first.status_code == 201
    first_id = first.json()["id"]

    # Exact duplicate fails with 409
    dup = client.post(
        "/api/v1/bookings",
        headers=customer_headers,
        json={"service_id": str(svc.id), "scheduled_at": slot_start.isoformat()},
    )
    assert dup.status_code == 409
    assert dup.json()["error"]["code"] == "TIME_SLOT_CONFLICT"

    # Partial overlap (+30 mins into a 60-min service) fails with 409
    overlap = client.post(
        "/api/v1/bookings",
        headers=customer_headers,
        json={
            "service_id": str(svc.id),
            "scheduled_at": (slot_start + timedelta(minutes=30)).isoformat(),
        },
    )
    assert overlap.status_code == 409
    assert overlap.json()["error"]["code"] == "TIME_SLOT_CONFLICT"

    # Back-to-back (+60 mins) succeeds
    adjacent = client.post(
        "/api/v1/bookings",
        headers=customer_headers,
        json={
            "service_id": str(svc.id),
            "scheduled_at": (slot_start + timedelta(minutes=60)).isoformat(),
        },
    )
    assert adjacent.status_code == 201

    # Cancel first booking -> slot becomes free again
    cancel_resp = client.patch(f"/api/v1/bookings/{first_id}/cancel", headers=customer_headers)
    assert cancel_resp.status_code == 200
    assert cancel_resp.json()["status"] == "CANCELLED"

    rebook = client.post(
        "/api/v1/bookings",
        headers=customer_headers,
        json={"service_id": str(svc.id), "scheduled_at": slot_start.isoformat()},
    )
    assert rebook.status_code == 201


def test_ownership_enforcement_prevents_other_customer_access_or_cancel(
    client: TestClient,
    db_session: Session,
    customer_headers: dict[str, str],
) -> None:
    svc = _create_sample_service(db_session)
    created = client.post(
        "/api/v1/bookings",
        headers=customer_headers,
        json={"service_id": str(svc.id), "scheduled_at": _future_iso(hours=12)},
    ).json()

    other_user = User(
        email="other.customer@fzptl.com",
        full_name="Other Customer",
        hashed_password=hash_password("Password123!"),
        role=UserRole.CUSTOMER,
        is_active=True,
    )
    db_session.add(other_user)
    db_session.commit()
    db_session.refresh(other_user)
    other_headers = {
        "Authorization": f"Bearer {create_access_token(subject=str(other_user.id), role='CUSTOMER')}"
    }

    view_resp = client.get(f"/api/v1/bookings/{created['id']}", headers=other_headers)
    assert view_resp.status_code == 403
    assert view_resp.json()["error"]["code"] == "BOOKING_ACCESS_DENIED"

    cancel_resp = client.patch(f"/api/v1/bookings/{created['id']}/cancel", headers=other_headers)
    assert cancel_resp.status_code == 403
    assert cancel_resp.json()["error"]["code"] == "BOOKING_ACCESS_DENIED"


def test_booking_state_machine_valid_and_invalid_transitions(
    client: TestClient,
    db_session: Session,
    customer_headers: dict[str, str],
    admin_headers: dict[str, str],
) -> None:
    svc = _create_sample_service(db_session)

    # Booking 1: PENDING -> CONFIRMED -> IN_PROGRESS -> COMPLETED
    b1 = client.post(
        "/api/v1/bookings",
        headers=customer_headers,
        json={"service_id": str(svc.id), "scheduled_at": _future_iso(hours=16)},
    ).json()
    b1_id = b1["id"]

    # Customer cannot call admin status update
    cust_admin_attempt = client.patch(
        f"/api/v1/admin/bookings/{b1_id}/status",
        headers=customer_headers,
        json={"status": "CONFIRMED"},
    )
    assert cust_admin_attempt.status_code == 403

    # Invalid jump PENDING -> COMPLETED rejected (409)
    bad_jump = client.patch(
        f"/api/v1/admin/bookings/{b1_id}/status",
        headers=admin_headers,
        json={"status": "COMPLETED"},
    )
    assert bad_jump.status_code == 409
    assert bad_jump.json()["error"]["code"] == "INVALID_STATUS_TRANSITION"

    # PENDING -> CONFIRMED
    assert (
        client.patch(
            f"/api/v1/admin/bookings/{b1_id}/status",
            headers=admin_headers,
            json={"status": "CONFIRMED"},
        ).status_code
        == 200
    )

    # CONFIRMED -> IN_PROGRESS
    assert (
        client.patch(
            f"/api/v1/admin/bookings/{b1_id}/status",
            headers=admin_headers,
            json={"status": "IN_PROGRESS"},
        ).status_code
        == 200
    )

    # Customer cannot cancel IN_PROGRESS booking
    cust_cancel_in_progress = client.patch(
        f"/api/v1/bookings/{b1_id}/cancel",
        headers=customer_headers,
    )
    assert cust_cancel_in_progress.status_code == 409
    assert cust_cancel_in_progress.json()["error"]["code"] == "INVALID_STATUS_TRANSITION"

    # Admin cannot cancel IN_PROGRESS directly (must complete)
    admin_cancel_in_progress = client.patch(
        f"/api/v1/admin/bookings/{b1_id}/status",
        headers=admin_headers,
        json={"status": "CANCELLED"},
    )
    assert admin_cancel_in_progress.status_code == 409

    # IN_PROGRESS -> COMPLETED
    done_resp = client.patch(
        f"/api/v1/admin/bookings/{b1_id}/status",
        headers=admin_headers,
        json={"status": "COMPLETED"},
    )
    assert done_resp.status_code == 200
    assert done_resp.json()["status"] == BookingStatus.COMPLETED.value

    # COMPLETED is terminal -> cannot reopen
    reopen_resp = client.patch(
        f"/api/v1/admin/bookings/{b1_id}/status",
        headers=admin_headers,
        json={"status": "PENDING"},
    )
    assert reopen_resp.status_code == 409
    assert reopen_resp.json()["error"]["code"] == "INVALID_STATUS_TRANSITION"

    # Stats endpoints reflect completed order and revenue
    my_stats = client.get("/api/v1/bookings/me/stats", headers=customer_headers)
    assert my_stats.status_code == 200
    assert my_stats.json()["completed"] == 1

    admin_stats = client.get("/api/v1/admin/stats", headers=admin_headers)
    assert admin_stats.status_code == 200
    assert admin_stats.json()["completed_bookings"] == 1
    assert Decimal(admin_stats.json()["completed_revenue"]) == Decimal("100.00")

    # Non-existent booking returns 404
    missing = client.get(f"/api/v1/bookings/{uuid.uuid4()}", headers=admin_headers)
    assert missing.status_code == 404
