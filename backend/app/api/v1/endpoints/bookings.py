from datetime import datetime
from typing import Literal
from uuid import UUID

from fastapi import APIRouter, Body, Depends, Query, status
from sqlalchemy.orm import Session

from app.api.v1.deps import get_current_user
from app.db.session import get_db
from app.models.enums import BookingStatus
from app.models.user import User
from app.schemas.booking import (
    BookingCancelRequest,
    BookingCreateRequest,
    BookingResponse,
    CustomerBookingStatsResponse,
)
from app.schemas.common import PaginatedResponse
from app.services.booking_service import BookingService

router = APIRouter(prefix="/bookings", tags=["Bookings"])
booking_service = BookingService()


@router.post(
    "",
    response_model=BookingResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create a new booking for an available service",
)
def create_booking(
    payload: BookingCreateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> BookingResponse:
    return booking_service.create_booking(db, customer=current_user, payload=payload)


@router.get(
    "/me",
    response_model=PaginatedResponse[BookingResponse],
    summary="List current user's booking history",
)
def list_my_bookings(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    status_filter: BookingStatus | None = Query(default=None, alias="status"),
    date_from: datetime | None = Query(default=None),
    date_to: datetime | None = Query(default=None),
    sort_by: Literal["created_at", "scheduled_at"] = Query(default="created_at"),
    sort_order: Literal["asc", "desc"] = Query(default="desc"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> PaginatedResponse[BookingResponse]:
    return booking_service.list_my_bookings(
        db,
        customer=current_user,
        page=page,
        page_size=page_size,
        status=status_filter,
        date_from=date_from,
        date_to=date_to,
        sort_by=sort_by,
        sort_order=sort_order,
    )


@router.get(
    "/me/stats",
    response_model=CustomerBookingStatsResponse,
    summary="Get booking counts by status for the current customer",
)
def get_my_booking_stats(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> CustomerBookingStatsResponse:
    return booking_service.get_my_stats(db, customer=current_user)


@router.get(
    "/{booking_id}",
    response_model=BookingResponse,
    summary="Get booking details (owner or admin)",
)
def get_booking_details(
    booking_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> BookingResponse:
    return booking_service.get_booking_details(db, booking_id=booking_id, current_user=current_user)


@router.patch(
    "/{booking_id}/cancel",
    response_model=BookingResponse,
    summary="Cancel an eligible booking owned by the current customer",
)
def cancel_my_booking(
    booking_id: UUID,
    payload: BookingCancelRequest | None = Body(default=None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> BookingResponse:
    return booking_service.cancel_my_booking(
        db,
        booking_id=booking_id,
        customer=current_user,
        payload=payload or BookingCancelRequest(),
    )
