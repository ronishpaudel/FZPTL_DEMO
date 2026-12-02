from decimal import Decimal
from typing import Any
from uuid import UUID

from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.models.service import Service


class ServiceRepository:
    """Data-access operations for Service entities."""

    def get_by_id(self, db: Session, service_id: UUID) -> Service | None:
        return db.scalar(select(Service).where(Service.id == service_id))

    def get_by_id_for_update(self, db: Session, service_id: UUID) -> Service | None:
        stmt = select(Service).where(Service.id == service_id).with_for_update()
        return db.scalar(stmt)

    def list_services(
        self,
        db: Session,
        *,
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
    ) -> tuple[list[Service], int]:
        filters = []
        if not include_inactive:
            filters.append(Service.is_active.is_(True))
        if search:
            pattern = f"%{search.strip()}%"
            filters.append(
                or_(
                    Service.name.ilike(pattern),
                    Service.description.ilike(pattern),
                    Service.category.ilike(pattern),
                )
            )
        if category:
            filters.append(func.lower(Service.category) == category.strip().lower())
        if is_available is not None:
            filters.append(Service.is_available.is_(is_available))
        if min_price is not None:
            filters.append(Service.price >= min_price)
        if max_price is not None:
            filters.append(Service.price <= max_price)

        total = int(db.scalar(select(func.count(Service.id)).where(*filters)) or 0)

        sort_columns = {
            "created_at": Service.created_at,
            "price": Service.price,
            "name": Service.name,
        }
        sort_col = sort_columns.get(sort_by, Service.created_at)
        order_expr = sort_col.asc() if sort_order == "asc" else sort_col.desc()

        stmt = (
            select(Service)
            .where(*filters)
            .order_by(order_expr, Service.id.asc())
            .offset((page - 1) * page_size)
            .limit(page_size)
        )
        items = list(db.scalars(stmt).all())
        return items, total

    def list_categories(self, db: Session, *, include_inactive: bool = False) -> list[str]:
        stmt = select(Service.category).distinct()
        if not include_inactive:
            stmt = stmt.where(Service.is_active.is_(True))
        stmt = stmt.order_by(Service.category.asc())
        return [row for row in db.scalars(stmt).all() if row]

    def create(
        self,
        db: Session,
        *,
        name: str,
        description: str,
        category: str,
        price: Decimal,
        duration_minutes: int,
        is_available: bool = True,
    ) -> Service:
        service = Service(
            name=name,
            description=description,
            category=category,
            price=price,
            duration_minutes=duration_minutes,
            is_available=is_available,
            is_active=True,
        )
        db.add(service)
        db.flush()
        return service

    def update(self, db: Session, service: Service, updates: dict[str, Any]) -> Service:
        for field, value in updates.items():
            setattr(service, field, value)
        db.add(service)
        db.flush()
        return service

    def count_totals(self, db: Session) -> tuple[int, int]:
        total = int(db.scalar(select(func.count(Service.id))) or 0)
        active = int(db.scalar(select(func.count(Service.id)).where(Service.is_active.is_(True))) or 0)
        return total, active
