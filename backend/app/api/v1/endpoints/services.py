from decimal import Decimal
from typing import Literal
from uuid import UUID

from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy.orm import Session

from app.api.v1.deps import get_current_user, require_admin
from app.db.session import get_db
from app.models.user import User
from app.schemas.common import PaginatedResponse
from app.schemas.service import ServiceCreateRequest, ServiceResponse, ServiceUpdateRequest
from app.services.service_catalog_service import ServiceCatalogService

router = APIRouter(prefix="/services", tags=["Services"])
service_catalog = ServiceCatalogService()


@router.get(
    "",
    response_model=PaginatedResponse[ServiceResponse],
    summary="List services with search, filters, sorting, and pagination",
)
def list_services(
    response: Response,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=12, ge=1, le=100),
    search: str | None = Query(default=None, max_length=120),
    category: str | None = Query(default=None, max_length=80),
    is_available: bool | None = Query(default=None),
    include_inactive: bool = Query(default=False),
    min_price: Decimal | None = Query(default=None, ge=0),
    max_price: Decimal | None = Query(default=None, ge=0),
    sort_by: Literal["created_at", "price", "name"] = Query(default="created_at"),
    sort_order: Literal["asc", "desc"] = Query(default="desc"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> PaginatedResponse[ServiceResponse]:
    result, cache_hit = service_catalog.list_services_with_cache_status(
        db,
        current_user=current_user,
        page=page,
        page_size=page_size,
        search=search,
        category=category,
        is_available=is_available,
        include_inactive=include_inactive,
        min_price=min_price,
        max_price=max_price,
        sort_by=sort_by,
        sort_order=sort_order,
    )
    response.headers["X-Cache"] = "HIT" if cache_hit else "MISS"
    return result


@router.get(
    "/categories",
    response_model=list[str],
    summary="List distinct service categories",
)
def list_service_categories(
    response: Response,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[str]:
    categories, cache_hit = service_catalog.list_categories_with_cache_status(
        db, current_user=current_user
    )
    response.headers["X-Cache"] = "HIT" if cache_hit else "MISS"
    return categories


@router.get(
    "/{service_id}",
    response_model=ServiceResponse,
    summary="Get service details by ID",
)
def get_service(
    service_id: UUID,
    response: Response,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> ServiceResponse:
    service, cache_hit = service_catalog.get_service_with_cache_status(
        db, service_id=service_id, current_user=current_user
    )
    response.headers["X-Cache"] = "HIT" if cache_hit else "MISS"
    return service


@router.post(
    "",
    response_model=ServiceResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create a new service (Admin only)",
)
def create_service(
    payload: ServiceCreateRequest,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
) -> ServiceResponse:
    return service_catalog.create_service(db, payload=payload)


@router.patch(
    "/{service_id}",
    response_model=ServiceResponse,
    summary="Update service details, pricing, or availability (Admin only)",
)
def update_service(
    service_id: UUID,
    payload: ServiceUpdateRequest,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
) -> ServiceResponse:
    return service_catalog.update_service(db, service_id=service_id, payload=payload)


@router.delete(
    "/{service_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Soft-delete / deactivate a service (Admin only)",
)
def delete_service(
    service_id: UUID,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
) -> None:
    service_catalog.deactivate_service(db, service_id=service_id)
