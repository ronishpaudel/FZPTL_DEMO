from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.exceptions import ConflictError, ForbiddenError, UnauthorizedError
from app.core.security import create_access_token, hash_password, verify_password
from app.models.enums import UserRole
from app.repositories.user_repository import UserRepository
from app.schemas.auth import AuthResponse, UserLoginRequest, UserRegisterRequest, UserResponse


class AuthService:
    """Business logic for user registration, authentication, and JWT issuance."""

    def __init__(self, user_repo: UserRepository | None = None) -> None:
        self.user_repo = user_repo or UserRepository()

    def register_customer(self, db: Session, payload: UserRegisterRequest) -> AuthResponse:
        existing = self.user_repo.get_by_email(db, payload.email)
        if existing is not None:
            raise ConflictError(
                message="An account with this email already exists.",
                code="EMAIL_ALREADY_EXISTS",
            )

        # Public registration always forces CUSTOMER role to prevent privilege escalation.
        user = self.user_repo.create(
            db,
            email=payload.email,
            full_name=payload.full_name,
            hashed_password=hash_password(payload.password),
            role=UserRole.CUSTOMER,
        )
        try:
            db.commit()
            db.refresh(user)
        except IntegrityError as exc:
            db.rollback()
            raise ConflictError(
                message="An account with this email already exists.",
                code="EMAIL_ALREADY_EXISTS",
            ) from exc

        token = create_access_token(subject=str(user.id), role=user.role.value)
        return AuthResponse(access_token=token, user=UserResponse.model_validate(user))

    def authenticate_user(self, db: Session, payload: UserLoginRequest) -> AuthResponse:
        user = self.user_repo.get_by_email(db, payload.email)
        if user is None or not verify_password(payload.password, user.hashed_password):
            raise UnauthorizedError(
                message="Invalid email or password.",
                code="INVALID_CREDENTIALS",
            )

        if not user.is_active:
            raise ForbiddenError(
                message="This user account has been deactivated.",
                code="ACCOUNT_INACTIVE",
            )

        token = create_access_token(subject=str(user.id), role=user.role.value)
        return AuthResponse(access_token=token, user=UserResponse.model_validate(user))
