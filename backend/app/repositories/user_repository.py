from uuid import UUID

from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.models.enums import UserRole
from app.models.user import User


class UserRepository:
    """Data-access operations for User entities."""

    def get_by_id(self, db: Session, user_id: UUID) -> User | None:
        stmt = select(User).where(User.id == user_id)
        return db.scalar(stmt)

    def get_by_email(self, db: Session, email: str) -> User | None:
        normalized = email.strip().lower()
        stmt = select(User).where(User.email == normalized)
        return db.scalar(stmt)

    def create(
        self,
        db: Session,
        *,
        email: str,
        full_name: str,
        hashed_password: str,
        role: UserRole = UserRole.CUSTOMER,
    ) -> User:
        user = User(
            email=email.strip().lower(),
            full_name=full_name.strip(),
            hashed_password=hashed_password,
            role=role,
        )
        db.add(user)
        db.flush()
        return user

    def list_users(
        self,
        db: Session,
        *,
        page: int = 1,
        page_size: int = 10,
        search: str | None = None,
        role: UserRole | None = None,
        sort_by: str = "created_at",
        sort_order: str = "desc",
    ) -> tuple[list[User], int]:
        filters = []
        if search:
            pattern = f"%{search.strip()}%"
            filters.append(or_(User.full_name.ilike(pattern), User.email.ilike(pattern)))
        if role is not None:
            filters.append(User.role == role)

        count_stmt = select(func.count(User.id)).where(*filters)
        total = int(db.scalar(count_stmt) or 0)

        sort_columns = {
            "created_at": User.created_at,
            "full_name": User.full_name,
            "email": User.email,
        }
        sort_col = sort_columns.get(sort_by, User.created_at)
        order_expr = sort_col.asc() if sort_order == "asc" else sort_col.desc()

        stmt = (
            select(User)
            .where(*filters)
            .order_by(order_expr)
            .offset((page - 1) * page_size)
            .limit(page_size)
        )
        items = list(db.scalars(stmt).all())
        return items, total

    def count_customers(self, db: Session) -> int:
        stmt = select(func.count(User.id)).where(User.role == UserRole.CUSTOMER)
        return int(db.scalar(stmt) or 0)
