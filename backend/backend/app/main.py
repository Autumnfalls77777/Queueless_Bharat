import os
from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings

async def ensure_auth_schema_and_seed_admin():
    from sqlalchemy import text
    from sqlalchemy.future import select
    from app.db.session import AsyncSessionLocal, engine
    from app.modules.auth.models import User, RoleEnum
    from app.core.security import get_user_password_hash

    async with engine.begin() as conn:
        await conn.execute(text("ALTER TABLE users ADD COLUMN IF NOT EXISTS email VARCHAR"))
        await conn.execute(text("ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash VARCHAR"))
        await conn.execute(text("ALTER TABLE users ADD COLUMN IF NOT EXISTS display_name VARCHAR"))
        await conn.execute(text("CREATE UNIQUE INDEX IF NOT EXISTS ix_users_email ON users (email) WHERE email IS NOT NULL"))

    admin_email = os.getenv("DEFAULT_ADMIN_EMAIL", "prabaljaiswal69420@gmail.com").strip().lower()
    admin_password = os.getenv("DEFAULT_ADMIN_PASSWORD", "autumnshade@12345")

    async with AsyncSessionLocal() as db:
        result = await db.execute(select(User).where(User.email == admin_email))
        user = result.scalar_one_or_none()
        if not user:
            user = User(
                email=admin_email,
                display_name="Prabal Jaiswal",
                role=RoleEnum.SUPER_ADMIN,
                password_hash=get_user_password_hash(admin_password),
                is_active=True,
            )
            db.add(user)
        else:
            user.role = RoleEnum.SUPER_ADMIN
            user.is_active = True
            if not user.password_hash:
                user.password_hash = get_user_password_hash(admin_password)
        await db.commit()

def create_app() -> FastAPI:
    app = FastAPI(
        title=settings.PROJECT_NAME,
        version=settings.VERSION,
        openapi_url=f"{settings.API_V1_STR}/openapi.json"
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=[
            "http://localhost:5173",
            "http://localhost:4173",
            "http://localhost:8001",
            "http://localhost:5001",
            "http://127.0.0.1:5173",
            "http://127.0.0.1:4173",
        ],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @app.on_event("startup")
    async def on_startup():
        from app.db.session import engine
        from app.db.base import Base
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)
        await ensure_auth_schema_and_seed_admin()
        print("Database tables initialized/verified on startup.")

    @app.get("/health")
    async def health_check():
        return {"status": "ok", "project": settings.PROJECT_NAME}

    @app.get("/favicon.ico", include_in_schema=False)
    async def favicon():
        favicon_path = os.path.join("app", "static", "favicon.ico")
        return FileResponse(favicon_path)

    from app.modules.auth.router import router as auth_router
    from app.modules.offices.router import router as offices_router
    from app.modules.queue.router import router as queue_router
    from app.modules.tokens.router import router as tokens_router
    from app.modules.ml.router import router as ml_router
    from app.websockets import router as websockets_router

    app.include_router(auth_router, prefix=f"{settings.API_V1_STR}/auth", tags=["auth"])
    app.include_router(offices_router, prefix=f"{settings.API_V1_STR}/public/offices", tags=["offices"])
    app.include_router(queue_router, prefix=f"{settings.API_V1_STR}/public/queues", tags=["queues"])
    app.include_router(tokens_router, prefix=f"{settings.API_V1_STR}/tokens", tags=["tokens"])
    app.include_router(ml_router, prefix=f"{settings.API_V1_STR}/internal", tags=["internal"])
    app.include_router(websockets_router, tags=["websockets"])

    # Mount static files (favicon, css, js, etc.)
    app.mount("/static", StaticFiles(directory="app/static"), name="static")

    return app

app = create_app()
