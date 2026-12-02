from typing import Literal

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.api.v1.deps import require_admin
from app.db.session import get_db
from app.models.enums import UserRole
from app.models.user import User
from app.schemas.auth import UserResponse
from app.schemas.common import PaginatedResponse
from app.services.user_service import UserService

router = APIRouter(prefix="/users", tags=["Users (Admin)"])
user_service = UserService()


@router.get(
    "",
    response_model=PaginatedResponse[UserResponse],
    summary="List registered users (Admin only)",
)
def list_users(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    search: str | None = Query(default=None, max_length=120),
    role: UserRole | None = Query(default=None),
    sort_by: Literal["created_at", "full_name", "email"] = Query(default="created_at"),
    sort_order: Literal["asc", "desc"] = Query(default="desc"),
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
) -> PaginatedResponse[UserResponse]:
    return user_service.list_users(
        db,
        page=page,
        page_size=page_size,
        search=search,
        role=role,
        sort_by=sort_by,
        sort_order=sort_order,
    )
