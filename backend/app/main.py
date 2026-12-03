from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from html import escape

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import HTMLResponse, JSONResponse, Response
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from app.api.v1.router import api_router
from app.core.config import settings
from app.core.exceptions import register_exception_handlers
from app.core.logging import RequestLoggingMiddleware, configure_logging, logger
from app.db.session import engine


@asynccontextmanager
async def lifespan(_: FastAPI) -> AsyncIterator[None]:
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        logger.info("DB connected successfully to backend (database=%s).", engine.url.database)
    except SQLAlchemyError as exc:
        logger.error("DB connection failed on backend startup: %s", exc)
    yield


def create_app() -> FastAPI:
    configure_logging()

    app = FastAPI(
        title=settings.APP_NAME,
        version="0.1.0",
        description="Service Booking & Order Management System API",
        docs_url="/docs",
        redoc_url="/redoc",
        openapi_url="/openapi.json",
        lifespan=lifespan,
    )

    register_exception_handlers(app)
    app.include_router(api_router, prefix=settings.API_V1_PREFIX)

    @app.get("/", include_in_schema=False)
    def root_status(request: Request) -> Response:
        frontend_url = settings.cors_origins_list[0] if settings.cors_origins_list else "http://localhost:5173"
        payload = {
            "status": "ok",
            "service": settings.APP_NAME,
            "version": "0.1.0",
            "message": "Backend API is running and ready for frontend requests.",
            "api_prefix": settings.API_V1_PREFIX,
            "health": f"{settings.API_V1_PREFIX}/health",
            "docs": "/docs",
            "frontend_url": frontend_url,
        }
        accept = request.headers.get("accept", "")
        if "text/html" in accept and "application/json" not in accept:
            safe_name = escape(settings.APP_NAME)
            safe_frontend = escape(frontend_url)
            safe_health = escape(f"{settings.API_V1_PREFIX}/health")
            html = f"""<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>{safe_name}</title>
    <style>
      body {{ margin: 0; font-family: system-ui, -apple-system, sans-serif; background: #f7f6f2; color: #141413; display: grid; place-items: center; min-height: 100vh; padding: 24px; }}
      .card {{ max-width: 520px; width: 100%; background: #ffffff; border: 1px solid #e4e2dc; border-radius: 16px; padding: 28px; }}
      .badge {{ display: inline-flex; align-items: center; gap: 8px; font-size: 12px; font-weight: 600; color: #0f766e; background: #f0fdfa; border: 1px solid #ccfbf1; border-radius: 999px; padding: 4px 12px; }}
      .dot {{ width: 8px; height: 8px; border-radius: 999px; background: #0f766e; }}
      h1 {{ margin: 16px 0 8px; font-size: 22px; letter-spacing: -0.02em; }}
      p {{ margin: 0 0 20px; font-size: 14px; line-height: 1.6; color: #57564f; }}
      .actions {{ display: flex; flex-wrap: wrap; gap: 10px; }}
      a {{ text-decoration: none; font-size: 13px; font-weight: 600; border-radius: 8px; padding: 9px 14px; }}
      .primary {{ background: #141413; color: #ffffff; }}
      .outline {{ background: #ffffff; color: #141413; border: 1px solid #d8d5cd; }}
    </style>
  </head>
  <body>
    <main class="card">
      <span class="badge"><span class="dot"></span>API Connected &amp; Running</span>
      <h1>{safe_name}</h1>
      <p>The FastAPI backend is online and serving requests at <code>{escape(settings.API_V1_PREFIX)}</code>. Use the frontend app to browse services and manage bookings, or inspect the interactive API docs below.</p>
      <div class="actions">
        <a class="primary" href="{safe_frontend}">Open Frontend</a>
        <a class="outline" href="/docs">Swagger Docs</a>
        <a class="outline" href="{safe_health}">Health Check</a>
      </div>
    </main>
  </body>
</html>"""
            return HTMLResponse(content=html)
        return JSONResponse(content=payload)

    app.add_middleware(RequestLoggingMiddleware)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    return app


app = create_app()
