from decimal import Decimal

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.logging import logger
from app.core.security import hash_password
from app.db.session import SessionLocal
from app.models.enums import UserRole
from app.models.service import Service
from app.models.user import User

SAMPLE_SERVICES: list[dict[str, object]] = [
    {
        "name": "Deep Home Cleaning",
        "description": "Comprehensive top-to-bottom cleaning for apartments and houses, including kitchen, bathrooms, and floor sanitization.",
        "category": "Home Cleaning",
        "price": Decimal("120.00"),
        "duration_minutes": 180,
        "is_available": True,
    },
    {
        "name": "Express Office Sanitization",
        "description": "Quick workspace disinfection, desk wipe-down, and high-touch surface treatment for small offices.",
        "category": "Home Cleaning",
        "price": Decimal("85.00"),
        "duration_minutes": 90,
        "is_available": True,
    },
    {
        "name": "Emergency Pipe & Leak Repair",
        "description": "Certified plumber inspection and immediate repair for leaking pipes, faucets, and under-sink drainage.",
        "category": "Plumbing",
        "price": Decimal("95.00"),
        "duration_minutes": 60,
        "is_available": True,
    },
    {
        "name": "Water Heater Diagnostics & Flush",
        "description": "Full sediment flush, thermostat calibration, and pressure valve safety inspection.",
        "category": "Plumbing",
        "price": Decimal("110.00"),
        "duration_minutes": 90,
        "is_available": True,
    },
    {
        "name": "Electrical Panel & Safety Audit",
        "description": "Licensed electrician inspection of circuit breakers, grounding, and outlet load safety.",
        "category": "Electrical",
        "price": Decimal("130.00"),
        "duration_minutes": 90,
        "is_available": True,
    },
    {
        "name": "Smart Home Wi-Fi & Network Setup",
        "description": "Mesh router placement, firewall hardening, and smart device pairing for seamless coverage.",
        "category": "IT Support",
        "price": Decimal("75.00"),
        "duration_minutes": 60,
        "is_available": True,
    },
    {
        "name": "Laptop Tune-Up & Malware Removal",
        "description": "OS optimization, SSD health check, thermal inspection, and complete malware cleanup.",
        "category": "IT Support",
        "price": Decimal("65.00"),
        "duration_minutes": 60,
        "is_available": True,
    },
    {
        "name": "AC Seasonal Servicing & Filter Clean",
        "description": "Coil cleaning, refrigerant pressure check, and airflow optimization before peak season.",
        "category": "HVAC",
        "price": Decimal("90.00"),
        "duration_minutes": 75,
        "is_available": False,
    },
]


def seed_database(db: Session) -> None:
    """Idempotently seed demo Admin, demo Customer, and sample services."""
    admin_email = settings.SEED_ADMIN_EMAIL.strip().lower()
    if db.scalar(select(User).where(User.email == admin_email)) is None:
        db.add(
            User(
                email=admin_email,
                full_name=settings.SEED_ADMIN_NAME,
                hashed_password=hash_password(settings.SEED_ADMIN_PASSWORD),
                role=UserRole.ADMIN,
                is_active=True,
            )
        )
        logger.info("Seeded demo admin: %s", admin_email)

    customer_email = "customer@fzptl.com"
    if db.scalar(select(User).where(User.email == customer_email)) is None:
        db.add(
            User(
                email=customer_email,
                full_name="Demo Customer",
                hashed_password=hash_password("Customer@12345"),
                role=UserRole.CUSTOMER,
                is_active=True,
            )
        )
        logger.info("Seeded demo customer: %s", customer_email)

    for svc_data in SAMPLE_SERVICES:
        exists = db.scalar(select(Service).where(Service.name == svc_data["name"]))
        if exists is None:
            db.add(Service(**svc_data, is_active=True))
            logger.info("Seeded service: %s", svc_data["name"])

    db.commit()


def main() -> None:
    with SessionLocal() as db:
        seed_database(db)
    logger.info("Database seeding completed successfully.")


if __name__ == "__main__":
    main()
