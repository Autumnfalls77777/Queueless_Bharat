from pydantic import BaseModel, ConfigDict
from typing import List

# -----------------
# Request Models
# -----------------

class PredictRequest(BaseModel):
    """Payload for predicting crowd surges for a specific day."""
    model_config = ConfigDict(extra='forbid')
    
    office_id: str
    office_type: str
    prediction_date: str # format: YYYY-MM-DD

class LeaveTimeRequest(BaseModel):
    """Payload for calculating when a user should leave."""
    model_config = ConfigDict(extra='forbid')
    
    office_id: str
    office_type: str
    distance_km: float
    travel_time_minutes: float
    traffic_delay_minutes: float
    target_date: str # format: YYYY-MM-DD

# -----------------
# Response Models
# -----------------

class HourlyPrediction(BaseModel):
    """A prediction for a single hour."""
    hour_slot: int
    predicted_crowd_level: str
    prediction_confidence: float

class PredictResponse(BaseModel):
    """Response containing hourly predictions for a day."""
    office_id: str
    prediction_date: str
    hourly_predictions: List[HourlyPrediction]

class QueueSnapshotResponse(BaseModel):
    """Response returning the latest snapshot of a queue."""
    office_id: str
    snapshot_timestamp: str
    people_in_queue: int
    estimated_wait_minutes: float
    crowd_level: str
    wait_time_confidence: str
    source: str
    ml_active: bool = False

class LeaveTimeResponse(BaseModel):
    """Response advising the user when to leave."""
    office_id: str
    adjusted_travel_time_minutes: float
    recommended_leave_time: str
    best_visit_window_start: str
    best_visit_window_end: str
    leave_now_alert: bool
    leave_now_reason: str

class HealthResponse(BaseModel):
    """Basic health check response."""
    status: str
    timestamp: str
