from decimal import Decimal
from uuid import UUID

from sqlalchemy.orm import Session

from app.core.cache import service_cache
from app.core.exceptions import BadRequestError, NotFoundError
from app.models.enums import UserRole
from app.models.user import User
from app.repositories.service_repository import ServiceRepository
from app.schemas.common import PaginatedResponse
from app.schemas.service import ServiceCreateRequest, ServiceResponse, ServiceUpdateRequest


class ServiceCatalogService:
    """Business logic for service catalog management and discovery."""

    def __init__(self, service_repo: ServiceRepository | None = None) -> None:
        self.service_repo = service_repo or ServiceRepository()

    def list_services(
        self,
        db: Session,
        *,
        current_user: User,
        page: int = 1,
        page_size: int = 12,
        search: str | None = None,
        category: str | None = None,
        is_available: bool | None = None,
        include_inactive: bool = False,
        min_price: Decimal | None = None,
        max_price: Decimal | None = None,
        sort_by: str = "created_at",
        sort_order: str = "desc",
    ) -> PaginatedResponse[ServiceResponse]:
        if min_price is not None and max_price is not None and min_price > max_price:
            raise BadRequestError(
                message="min_price cannot be greater than max_price.",
                code="INVALID_PRICE_RANGE",
            )

        # Customers can only browse active services; Admins may inspect inactive ones.
        effective_include_inactive = include_inactive and current_user.role == UserRole.ADMIN

        cache_params = {
            "page": page,
            "page_size": page_size,
            "search": search,
            "category": category,
            "is_available": is_available,
            "include_inactive": effective_include_inactive,
            "min_price": min_price,
            "max_price": max_price,
            "sort_by": sort_by,
            "sort_order": sort_order,
        }
        cache_key = service_cache.build_list_key(cache_params)
        cached = service_cache.get_json(cache_key)
        if cached is not None:
            return PaginatedResponse[ServiceResponse].model_validate(cached)

        services, total = self.service_repo.list_services(
            db,
            page=page,
            page_size=page_size,
            search=search,
            category=category,
            is_available=is_available,
            include_inactive=effective_include_inactive,
            min_price=min_price,
            max_price=max_price,
            sort_by=sort_by,
            sort_order=sort_order,
        )
        items = [ServiceResponse.model_validate(svc) for svc in services]
        result = PaginatedResponse.create(items=items, total=total, page=page, page_size=page_size)
        service_cache.set_json(cache_key, result.model_dump(mode="json"), ttl_seconds=60)
        return result

    def list_categories(self, db: Session, *, current_user: User) -> list[str]:
        include_inactive = current_user.role == UserRole.ADMIN
        return self.service_repo.list_categories(db, include_inactive=include_inactive)

    def get_service(self, db: Session, *, service_id: UUID, current_user: User) -> ServiceResponse:
        service = self.service_repo.get_by_id(db, service_id)
        if service is None:
            raise NotFoundError(message="Service not found.", code="SERVICE_NOT_FOUND")
        if not service.is_active and current_user.role != UserRole.ADMIN:
            raise NotFoundError(message="Service not found.", code="SERVICE_NOT_FOUND")
        return ServiceResponse.model_validate(service)

    def create_service(self, db: Session, *, payload: ServiceCreateRequest) -> ServiceResponse:
        service = self.service_repo.create(
            db,
            name=payload.name,
            description=payload.description,
            category=payload.category,
            price=payload.price,
            duration_minutes=payload.duration_minutes,
            is_available=payload.is_available,
        )
        db.commit()
        db.refresh(service)
        service_cache.invalidate_services()
        return ServiceResponse.model_validate(service)

    def update_service(
        self,
        db: Session,
        *,
        service_id: UUID,
        payload: ServiceUpdateRequest,
    ) -> ServiceResponse:
        service = self.service_repo.get_by_id(db, service_id)
        if service is None:
            raise NotFoundError(message="Service not found.", code="SERVICE_NOT_FOUND")

        updates = payload.model_dump(exclude_unset=True)
        if not updates:
            return ServiceResponse.model_validate(service)

        self.service_repo.update(db, service, updates)
        db.commit()
        db.refresh(service)
        service_cache.invalidate_services()
        return ServiceResponse.model_validate(service)

    def deactivate_service(self, db: Session, *, service_id: UUID) -> None:
        service = self.service_repo.get_by_id(db, service_id)
        if service is None:
            raise NotFoundError(message="Service not found.", code="SERVICE_NOT_FOUND")

        self.service_repo.update(db, service, {"is_active": False, "is_available": False})
        db.commit()
        service_cache.invalidate_services()
