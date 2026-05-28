import os
from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings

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
