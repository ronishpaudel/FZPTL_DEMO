from sqlalchemy.orm import Session

from app.models.enums import UserRole
from app.repositories.user_repository import UserRepository
from app.schemas.auth import UserResponse
from app.schemas.common import PaginatedResponse


class UserService:
    """Business logic for admin user directory queries."""

    def __init__(self, user_repo: UserRepository | None = None) -> None:
        self.user_repo = user_repo or UserRepository()

    def list_users(
        self,
        db: Session,
        *,
        page: int,
        page_size: int,
        search: str | None = None,
        role: UserRole | None = None,
        sort_by: str = "created_at",
        sort_order: str = "desc",
    ) -> PaginatedResponse[UserResponse]:
        users, total = self.user_repo.list_users(
            db,
            page=page,
            page_size=page_size,
            search=search,
            role=role,
            sort_by=sort_by,
            sort_order=sort_order,
        )
        items = [UserResponse.model_validate(user) for user in users]
        return PaginatedResponse.create(items=items, total=total, page=page, page_size=page_size)
