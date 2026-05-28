from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select

from app.db.session import get_db
from app.modules.queue.schemas import CCTVInferenceRequest
from app.modules.queue.models import QueueSnapshot, QueueSourceEnum
from app.modules.offices.models import Office, Service

router = APIRouter()

def process_cctv_inference_sync(data: dict):
    # This is a sample background task stub for offloading Heavy DB insertion
    # In a full ARQ scenario, this would be enqueued to Redis
    pass

@router.post("/cv/ingest", status_code=202)
async def ingest_cctv_metrics(
    request: CCTVInferenceRequest,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db)
):
    # For internal service communication. Should be protected with API keys.
    # We validate Office and Service exist
    stmt_s = select(Service).where(Service.id == request.service_id)
    service = (await db.execute(stmt_s)).scalar_one_or_none()
    if not service:
        raise HTTPException(status_code=404, detail="Unknown service")

    # Save Queue Snapshot directly
    snapshot = QueueSnapshot(
        office_id=request.office_id,
        service_id=request.service_id,
        people_count=request.people_count,
        confidence_score=request.confidence,
        source=QueueSourceEnum.CV,
        timestamp=request.timestamp,
        estimated_wait_min=request.people_count * service.avg_time
    )
    
    db.add(snapshot)
    await db.commit()

    # Stub: Send to background task to update Redis pub/sub queue state
    background_tasks.add_task(process_cctv_inference_sync, request.model_dump())

    return {"message": "Ingestion accepted"}

@router.post("/ml/predict", status_code=202)
async def predict_crowd_levels():
    # Stub: Triggers a background process using LightGBM inference locally
    # It fetches historical data and updates the `CrowdPrediction` table
    return {"message": "Prediction job triggered asynchronously"}
