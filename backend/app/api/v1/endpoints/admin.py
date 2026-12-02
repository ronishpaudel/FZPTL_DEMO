from datetime import datetime
from typing import Literal
from uuid import UUID

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.api.v1.deps import require_admin
from app.db.session import get_db
from app.models.enums import BookingStatus
from app.models.user import User
from app.schemas.booking import (
    AdminOverviewStatsResponse,
    BookingResponse,
    BookingStatusUpdateRequest,
)
from app.schemas.common import PaginatedResponse
from app.services.booking_service import BookingService

router = APIRouter(prefix="/admin", tags=["Admin"])
booking_service = BookingService()


@router.get(
    "/bookings",
    response_model=PaginatedResponse[BookingResponse],
    summary="List all customer bookings with filters and pagination (Admin only)",
)
def list_all_bookings(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    status_filter: BookingStatus | None = Query(default=None, alias="status"),
    date_from: datetime | None = Query(default=None),
    date_to: datetime | None = Query(default=None),
    service_id: UUID | None = Query(default=None),
    customer_id: UUID | None = Query(default=None),
    sort_by: Literal["created_at", "scheduled_at"] = Query(default="created_at"),
    sort_order: Literal["asc", "desc"] = Query(default="desc"),
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
) -> PaginatedResponse[BookingResponse]:
    return booking_service.list_all_bookings(
        db,
        page=page,
        page_size=page_size,
        status=status_filter,
        date_from=date_from,
        date_to=date_to,
        service_id=service_id,
        customer_id=customer_id,
        sort_by=sort_by,
        sort_order=sort_order,
    )


@router.patch(
    "/bookings/{booking_id}/status",
    response_model=BookingResponse,
    summary="Transition a booking's status using strict state machine rules (Admin only)",
)
def update_booking_status(
    booking_id: UUID,
    payload: BookingStatusUpdateRequest,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
) -> BookingResponse:
    return booking_service.update_booking_status(db, booking_id=booking_id, payload=payload)


@router.get(
    "/stats",
    response_model=AdminOverviewStatsResponse,
    summary="Get overview KPIs for the admin dashboard (Admin only)",
)
def get_admin_stats(
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
) -> AdminOverviewStatsResponse:
    return booking_service.get_admin_overview_stats(db)
