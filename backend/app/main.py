from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import get_settings
from app.database import check_db_connection
from app.routers import events, auth, uploads, analytics, categories, admin

settings = get_settings()


def create_app() -> FastAPI:
    app = FastAPI(
        title="Local Event Finder API",
        version="1.0.0",
        description="Backend API for the Local Event Finder, Submission, and Analytics Platform.",
        docs_url="/docs" if not settings.is_production else None,
        redoc_url="/redoc" if not settings.is_production else None,
    )

    # ── CORS ─────────────────────────────────────────────────────────────────
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.allowed_origins_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    # ── Routers ───────────────────────────────────────────────────────────────
    api_prefix = "/api"
    app.include_router(events.router,     prefix=api_prefix)
    app.include_router(auth.router,       prefix=api_prefix)
    app.include_router(uploads.router,    prefix=api_prefix)
    app.include_router(analytics.router,  prefix=api_prefix)
    app.include_router(categories.router, prefix=api_prefix)
    app.include_router(admin.router,      prefix=api_prefix)

    # ── Health check ──────────────────────────────────────────────────────────
    @app.get("/health", tags=["Health"])
    def health():
        db_ok = check_db_connection()
        return {
            "status": "ok" if db_ok else "degraded",
            "db": "ok" if db_ok else "unreachable",
            "env": settings.app_env,
        }

    return app


app = create_app()
