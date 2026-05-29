from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import uvicorn
import config
from api.routes import router
from utils.logger import get_logger

logger = get_logger(__name__)

def create_app() -> FastAPI:
    app = FastAPI(
        title="Queue-less BHARAT ML API",
        description="ML module for queue detection and crowd prediction",
        version="1.0.0"
    )
    
    app.add_middleware(
        CORSMiddleware,
        allow_origins=[
            "http://localhost:5173",
            "http://localhost:4173",
            "http://localhost:8000",
            "http://localhost:5001",
            "http://127.0.0.1:5173",
            "http://127.0.0.1:4173",
        ],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    
    app.include_router(router, prefix="")
    
    # Mount static files to serve uploaded video footage to the frontend
    from fastapi.staticfiles import StaticFiles
    import os
    os.makedirs("data", exist_ok=True)
    os.makedirs("data/uploads", exist_ok=True)
    app.mount("/static", StaticFiles(directory="data"), name="static")
    
    @app.on_event("startup")
    async def startup_event():
        logger.info(f"ML API server started on port {config.ML_API_PORT}")
        
    return app

app = create_app()

if __name__ == "__main__":
    uvicorn.run("api.server:app", host=config.ML_API_HOST, port=config.ML_API_PORT, reload=False)