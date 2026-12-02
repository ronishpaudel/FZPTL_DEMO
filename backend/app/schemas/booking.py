from datetime import datetime, timezone
from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.models.enums import BookingStatus
from app.schemas.auth import UserResponse
from app.schemas.service import ServiceResponse


class BookingCreateRequest(BaseModel):
    service_id: UUID
    scheduled_at: datetime
    notes: str | None = Field(default=None, max_length=2000)

    @field_validator("scheduled_at")
    @classmethod
    def ensure_timezone_aware_utc(cls, value: datetime) -> datetime:
        if value.tzinfo is None or value.utcoffset() is None:
            raise ValueError("scheduled_at must include timezone information (e.g. UTC ISO-8601).")
        return value.astimezone(timezone.utc)

    @field_validator("notes")
    @classmethod
    def clean_notes(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        return cleaned or None


class BookingCancelRequest(BaseModel):
    cancellation_reason: str | None = Field(default=None, max_length=500)

    @field_validator("cancellation_reason")
    @classmethod
    def clean_reason(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        return cleaned or None


class BookingStatusUpdateRequest(BaseModel):
    status: BookingStatus
    cancellation_reason: str | None = Field(default=None, max_length=500)

    @field_validator("cancellation_reason")
    @classmethod
    def clean_reason(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        return cleaned or None


class BookingResponse(BaseModel):
    id: UUID
    customer_id: UUID
    service_id: UUID
    scheduled_at: datetime
    status: BookingStatus
    total_price: Decimal
    notes: str | None
    cancellation_reason: str | None
    created_at: datetime
    updated_at: datetime
    service: ServiceResponse | None = None
    customer: UserResponse | None = None

    model_config = ConfigDict(from_attributes=True)


class CustomerBookingStatsResponse(BaseModel):
    total: int
    pending: int
    confirmed: int
    in_progress: int
    completed: int
    cancelled: int


class AdminOverviewStatsResponse(BaseModel):
    total_bookings: int
    pending_bookings: int
    confirmed_bookings: int
    in_progress_bookings: int
    completed_bookings: int
    cancelled_bookings: int
    total_services: int
    active_services: int
    total_customers: int
    completed_revenue: Decimal
