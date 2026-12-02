from uuid import UUID

from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.core.exceptions import ForbiddenError, UnauthorizedError
from app.core.security import decode_access_token
from app.db.session import get_db
from app.models.enums import UserRole
from app.models.user import User
from app.repositories.user_repository import UserRepository

bearer_scheme = HTTPBearer(auto_error=False)


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> User:
    if credentials is None or credentials.scheme.lower() != "bearer":
        raise UnauthorizedError(message="Missing or invalid Authorization header.", code="UNAUTHORIZED")

    payload = decode_access_token(credentials.credentials)

    try:
        user_id = UUID(str(payload["sub"]))
    except (ValueError, KeyError) as exc:
        raise UnauthorizedError(message="Invalid token subject.", code="INVALID_TOKEN") from exc

    user = UserRepository().get_by_id(db, user_id)
    if user is None:
        raise UnauthorizedError(message="User associated with token no longer exists.", code="UNAUTHORIZED")
    if not user.is_active:
        raise ForbiddenError(message="This user account has been deactivated.", code="ACCOUNT_INACTIVE")

    return user


def require_admin(current_user: User = Depends(get_current_user)) -> User:
    if current_user.role != UserRole.ADMIN:
        raise ForbiddenError(
            message="Administrator privileges are required for this action.",
            code="ADMIN_REQUIRED",
        )
    return current_user
