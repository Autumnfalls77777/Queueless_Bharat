from pydantic import BaseModel, ConfigDict, Field
from uuid import UUID
from datetime import datetime
from typing import Optional
from app.modules.queue.models import QueueSourceEnum, PredictionLevelEnum

class QueueSnapshotRead(BaseModel):
    id: UUID
    office_id: UUID
    service_id: UUID
    people_count: int
    estimated_wait_min: int
    source: QueueSourceEnum
    confidence_score: Optional[float] = None
    timestamp: datetime
    
    model_config = ConfigDict(from_attributes=True)

class QueueCostCalculateRequest(BaseModel):
    office_id: UUID
    service_id: UUID
    citizen_lat: float
    citizen_lng: float
    office_lat: float
    office_lng: float

class QueueCostResponse(BaseModel):
    success: bool
    office_status: str
    travel_time_minutes: int
    expected_queue_wait_minutes: int
    total_time_cost_minutes: int

class CCTVInferenceRequest(BaseModel):
    office_id: UUID
    service_id: UUID
    people_count: int
    confidence: float
    timestamp: datetime

class BroadcastCreate(BaseModel):
    title: str
    message: str
    region: str
    hazard_type: str
    priority: str

class BroadcastRead(BroadcastCreate):
    id: UUID
    active: bool
    created_at: datetime
    
    model_config = ConfigDict(from_attributes=True)

class IncidentCreate(BaseModel):
    category: str
    description: str
    location: str
    severity: Optional[str] = "medium"

class IncidentUpdate(BaseModel):
    status: Optional[str] = None
    severity: Optional[str] = None

class IncidentRead(IncidentCreate):
    id: UUID
    status: str
    image_url: Optional[str] = None
    created_at: datetime
    
    model_config = ConfigDict(from_attributes=True)
