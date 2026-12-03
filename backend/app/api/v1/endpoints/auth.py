from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.api.v1.deps import get_current_user
from app.core.rate_limit import rate_limit_login, rate_limit_register
from app.db.session import get_db
from app.models.user import User
from app.schemas.auth import AuthResponse, UserLoginRequest, UserRegisterRequest, UserResponse
from app.services.auth_service import AuthService

router = APIRouter(prefix="/auth", tags=["Authentication"])
auth_service = AuthService()


@router.post(
    "/register",
    response_model=AuthResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(rate_limit_register)],
    summary="Register a new customer account",
)
def register(payload: UserRegisterRequest, db: Session = Depends(get_db)) -> AuthResponse:
    return auth_service.register_customer(db, payload)


@router.post(
    "/login",
    response_model=AuthResponse,
    status_code=status.HTTP_200_OK,
    dependencies=[Depends(rate_limit_login)],
    summary="Authenticate and receive JWT access token",
)
def login(payload: UserLoginRequest, db: Session = Depends(get_db)) -> AuthResponse:
    return auth_service.authenticate_user(db, payload)


@router.get(
    "/me",
    response_model=UserResponse,
    status_code=status.HTTP_200_OK,
    summary="Get current authenticated user profile",
)
def get_me(current_user: User = Depends(get_current_user)) -> UserResponse:
    return UserResponse.model_validate(current_user)
