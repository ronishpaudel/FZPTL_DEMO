from uuid import UUID

from sqlalchemy import select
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
