from datetime import datetime, timezone
from uuid import UUID

from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.exceptions import (
    BadRequestError,
    ConflictError,
    ForbiddenError,
    InvalidTransitionError,
    NotFoundError,
)
from app.models.enums import BookingStatus, UserRole
from app.models.user import User
from app.repositories.booking_repository import BookingRepository
from app.repositories.service_repository import ServiceRepository
from app.repositories.user_repository import UserRepository
from app.schemas.booking import (
    AdminOverviewStatsResponse,
    BookingCancelRequest,
    BookingCreateRequest,
    BookingResponse,
    BookingStatusUpdateRequest,
    CustomerBookingStatsResponse,
)
from app.schemas.common import PaginatedResponse

ALLOWED_TRANSITIONS: dict[BookingStatus, set[BookingStatus]] = {
    BookingStatus.PENDING: {BookingStatus.CONFIRMED, BookingStatus.CANCELLED},
    BookingStatus.CONFIRMED: {BookingStatus.IN_PROGRESS, BookingStatus.CANCELLED},
    BookingStatus.IN_PROGRESS: {BookingStatus.COMPLETED},
    BookingStatus.COMPLETED: set(),
    BookingStatus.CANCELLED: set(),
}

CUSTOMER_CANCELLABLE_STATUSES: set[BookingStatus] = {
    BookingStatus.PENDING,
    BookingStatus.CONFIRMED,
}


class BookingService:
    """Business logic for booking creation, concurrency control, and status state machine."""

    def __init__(
        self,
        booking_repo: BookingRepository | None = None,
        service_repo: ServiceRepository | None = None,
        user_repo: UserRepository | None = None,
    ) -> None:
        self.booking_repo = booking_repo or BookingRepository()
        self.service_repo = service_repo or ServiceRepository()
        self.user_repo = user_repo or UserRepository()

    def create_booking(
        self,
        db: Session,
        *,
        customer: User,
        payload: BookingCreateRequest,
    ) -> BookingResponse:
        now_utc = datetime.now(timezone.utc)
        if payload.scheduled_at <= now_utc:
            raise BadRequestError(
                message="Booking date and time must be in the future.",
                code="INVALID_SCHEDULE_TIME",
            )

        # Lock the target service row to serialize concurrent slot checks for this service.
        service = self.service_repo.get_by_id_for_update(db, payload.service_id)
        if service is None or not service.is_active:
            raise NotFoundError(message="Service not found.", code="SERVICE_NOT_FOUND")

        if not service.is_available:
            raise BadRequestError(
                message="This service is currently unavailable for booking.",
                code="SERVICE_UNAVAILABLE",
            )

        if self.booking_repo.has_overlapping_booking(
            db,
            service_id=service.id,
            new_start=payload.scheduled_at,
            duration_minutes=service.duration_minutes,
        ):
            raise ConflictError(
                message="The selected time slot overlaps with an existing booking for this service.",
                code="TIME_SLOT_CONFLICT",
            )

        booking = self.booking_repo.create(
            db,
            customer_id=customer.id,
            service_id=service.id,
            scheduled_at=payload.scheduled_at,
            total_price=service.price,
            notes=payload.notes,
        )

        try:
            db.commit()
        except IntegrityError as exc:
            db.rollback()
            raise ConflictError(
                message="This time slot was just booked by another customer. Please choose another time.",
                code="TIME_SLOT_CONFLICT",
            ) from exc

        created = self.booking_repo.get_by_id(db, booking.id)
        return BookingResponse.model_validate(created)

    def list_my_bookings(
        self,
        db: Session,
        *,
        customer: User,
        page: int = 1,
        page_size: int = 10,
        status: BookingStatus | None = None,
        date_from: datetime | None = None,
        date_to: datetime | None = None,
        sort_by: str = "created_at",
        sort_order: str = "desc",
    ) -> PaginatedResponse[BookingResponse]:
        bookings, total = self.booking_repo.list_bookings(
            db,
            page=page,
            page_size=page_size,
            customer_id=customer.id,
            status=status,
            date_from=date_from,
            date_to=date_to,
            sort_by=sort_by,
            sort_order=sort_order,
        )
        items = [BookingResponse.model_validate(b) for b in bookings]
        return PaginatedResponse.create(items=items, total=total, page=page, page_size=page_size)

    def get_my_stats(self, db: Session, *, customer: User) -> CustomerBookingStatsResponse:
        counts = self.booking_repo.get_status_counts(db, customer_id=customer.id)
        total = sum(counts.values())
        return CustomerBookingStatsResponse(
            total=total,
            pending=counts[BookingStatus.PENDING],
            confirmed=counts[BookingStatus.CONFIRMED],
            in_progress=counts[BookingStatus.IN_PROGRESS],
            completed=counts[BookingStatus.COMPLETED],
            cancelled=counts[BookingStatus.CANCELLED],
        )

    def get_booking_details(
        self,
        db: Session,
        *,
        booking_id: UUID,
        current_user: User,
    ) -> BookingResponse:
        booking = self.booking_repo.get_by_id(db, booking_id)
        if booking is None:
            raise NotFoundError(message="Booking not found.", code="BOOKING_NOT_FOUND")

        if current_user.role != UserRole.ADMIN and booking.customer_id != current_user.id:
            raise ForbiddenError(
                message="You do not have permission to view this booking.",
                code="BOOKING_ACCESS_DENIED",
            )
        return BookingResponse.model_validate(booking)

    def cancel_my_booking(
        self,
        db: Session,
        *,
        booking_id: UUID,
        customer: User,
        payload: BookingCancelRequest,
    ) -> BookingResponse:
        booking = self.booking_repo.get_by_id_for_update(db, booking_id)
        if booking is None:
            raise NotFoundError(message="Booking not found.", code="BOOKING_NOT_FOUND")

        if booking.customer_id != customer.id:
            raise ForbiddenError(
                message="You can only cancel your own bookings.",
                code="BOOKING_ACCESS_DENIED",
            )

        if booking.status not in CUSTOMER_CANCELLABLE_STATUSES:
            raise InvalidTransitionError(booking.status.value, BookingStatus.CANCELLED.value)

        booking.status = BookingStatus.CANCELLED
        booking.cancellation_reason = payload.cancellation_reason
        db.commit()
        updated = self.booking_repo.get_by_id(db, booking.id)
        return BookingResponse.model_validate(updated)

    def list_all_bookings(
        self,
        db: Session,
        *,
        page: int = 1,
        page_size: int = 10,
        status: BookingStatus | None = None,
        date_from: datetime | None = None,
        date_to: datetime | None = None,
        service_id: UUID | None = None,
        customer_id: UUID | None = None,
        sort_by: str = "created_at",
        sort_order: str = "desc",
    ) -> PaginatedResponse[BookingResponse]:
        bookings, total = self.booking_repo.list_bookings(
            db,
            page=page,
            page_size=page_size,
            customer_id=customer_id,
            service_id=service_id,
            status=status,
            date_from=date_from,
            date_to=date_to,
            sort_by=sort_by,
            sort_order=sort_order,
        )
        items = [BookingResponse.model_validate(b) for b in bookings]
        return PaginatedResponse.create(items=items, total=total, page=page, page_size=page_size)

    def update_booking_status(
        self,
        db: Session,
        *,
        booking_id: UUID,
        payload: BookingStatusUpdateRequest,
    ) -> BookingResponse:
        booking = self.booking_repo.get_by_id_for_update(db, booking_id)
        if booking is None:
            raise NotFoundError(message="Booking not found.", code="BOOKING_NOT_FOUND")

        allowed_targets = ALLOWED_TRANSITIONS.get(booking.status, set())
        if payload.status not in allowed_targets:
            raise InvalidTransitionError(booking.status.value, payload.status.value)

        booking.status = payload.status
        if payload.status == BookingStatus.CANCELLED and payload.cancellation_reason:
            booking.cancellation_reason = payload.cancellation_reason

        db.commit()
        updated = self.booking_repo.get_by_id(db, booking.id)
        return BookingResponse.model_validate(updated)

    def get_admin_overview_stats(self, db: Session) -> AdminOverviewStatsResponse:
        counts = self.booking_repo.get_status_counts(db)
        total_services, active_services = self.service_repo.count_totals(db)
        total_customers = self.user_repo.count_customers(db)
        completed_revenue = self.booking_repo.get_completed_revenue(db)

        return AdminOverviewStatsResponse(
            total_bookings=sum(counts.values()),
            pending_bookings=counts[BookingStatus.PENDING],
            confirmed_bookings=counts[BookingStatus.CONFIRMED],
            in_progress_bookings=counts[BookingStatus.IN_PROGRESS],
            completed_bookings=counts[BookingStatus.COMPLETED],
            cancelled_bookings=counts[BookingStatus.CANCELLED],
            total_services=total_services,
            active_services=active_services,
            total_customers=total_customers,
            completed_revenue=completed_revenue,
        )
