from datetime import datetime, timedelta, timezone
from decimal import Decimal
from uuid import UUID

from sqlalchemy import func, select
from sqlalchemy.orm import Session, joinedload

from app.models.booking import Booking
from app.models.enums import BookingStatus


def _as_utc(dt: datetime) -> datetime:
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


class BookingRepository:
    """Data-access operations for Booking entities with eager loading and row locking."""

    def get_by_id(self, db: Session, booking_id: UUID) -> Booking | None:
        stmt = (
            select(Booking)
            .options(joinedload(Booking.service), joinedload(Booking.customer))
            .where(Booking.id == booking_id)
        )
        return db.scalar(stmt)

    def get_by_id_for_update(self, db: Session, booking_id: UUID) -> Booking | None:
        stmt = (
            select(Booking)
            .options(joinedload(Booking.service), joinedload(Booking.customer))
            .where(Booking.id == booking_id)
            .with_for_update()
        )
        return db.scalar(stmt)

    def has_overlapping_booking(
        self,
        db: Session,
        *,
        service_id: UUID,
        new_start: datetime,
        duration_minutes: int,
    ) -> bool:
        """
        Check whether [new_start, new_start + duration) overlaps any non-cancelled
        booking for the same service. Caller holds FOR UPDATE lock on the service row.
        """
        new_start_utc = _as_utc(new_start)
        new_end_utc = new_start_utc + timedelta(minutes=duration_minutes)
        window_start = new_start_utc - timedelta(hours=24)

        stmt = (
            select(Booking.scheduled_at)
            .where(
                Booking.service_id == service_id,
                Booking.status != BookingStatus.CANCELLED,
                Booking.scheduled_at >= window_start,
                Booking.scheduled_at < new_end_utc,
            )
        )
        existing_starts = list(db.scalars(stmt).all())
        for raw_start in existing_starts:
            existing_start = _as_utc(raw_start)
            existing_end = existing_start + timedelta(minutes=duration_minutes)
            if existing_start < new_end_utc and existing_end > new_start_utc:
                return True
        return False

    def create(
        self,
        db: Session,
        *,
        customer_id: UUID,
        service_id: UUID,
        scheduled_at: datetime,
        total_price: Decimal,
        notes: str | None,
    ) -> Booking:
        booking = Booking(
            customer_id=customer_id,
            service_id=service_id,
            scheduled_at=_as_utc(scheduled_at),
            status=BookingStatus.PENDING,
            total_price=total_price,
            notes=notes,
        )
        db.add(booking)
        db.flush()
        return booking

    def list_bookings(
        self,
        db: Session,
        *,
        page: int = 1,
        page_size: int = 10,
        customer_id: UUID | None = None,
        service_id: UUID | None = None,
        status: BookingStatus | None = None,
        date_from: datetime | None = None,
        date_to: datetime | None = None,
        sort_by: str = "created_at",
        sort_order: str = "desc",
    ) -> tuple[list[Booking], int]:
        filters = []
        if customer_id is not None:
            filters.append(Booking.customer_id == customer_id)
        if service_id is not None:
            filters.append(Booking.service_id == service_id)
        if status is not None:
            filters.append(Booking.status == status)
        if date_from is not None:
            filters.append(Booking.scheduled_at >= _as_utc(date_from))
        if date_to is not None:
            filters.append(Booking.scheduled_at <= _as_utc(date_to))

        total = int(db.scalar(select(func.count(Booking.id)).where(*filters)) or 0)

        sort_columns = {
            "created_at": Booking.created_at,
            "scheduled_at": Booking.scheduled_at,
        }
        sort_col = sort_columns.get(sort_by, Booking.created_at)
        order_expr = sort_col.asc() if sort_order == "asc" else sort_col.desc()

        stmt = (
            select(Booking)
            .options(joinedload(Booking.service), joinedload(Booking.customer))
            .where(*filters)
            .order_by(order_expr, Booking.id.asc())
            .offset((page - 1) * page_size)
            .limit(page_size)
        )
        items = list(db.scalars(stmt).unique().all())
        return items, total

    def get_status_counts(self, db: Session, *, customer_id: UUID | None = None) -> dict[BookingStatus, int]:
        stmt = select(Booking.status, func.count(Booking.id)).group_by(Booking.status)
        if customer_id is not None:
            stmt = stmt.where(Booking.customer_id == customer_id)
        rows = db.execute(stmt).all()
        counts: dict[BookingStatus, int] = {status: 0 for status in BookingStatus}
        for row_status, count in rows:
            counts[row_status] = int(count)
        return counts

    def get_completed_revenue(self, db: Session) -> Decimal:
        stmt = select(func.coalesce(func.sum(Booking.total_price), Decimal("0.00"))).where(
            Booking.status == BookingStatus.COMPLETED
        )
        result = db.scalar(stmt)
        return Decimal(str(result or "0.00"))
