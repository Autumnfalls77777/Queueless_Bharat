from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from uuid import UUID
from datetime import datetime

from app.db.session import get_db
from app.modules.queue.models import QueueSnapshot
from app.modules.queue.schemas import QueueSnapshotRead, QueueCostCalculateRequest, QueueCostResponse

router = APIRouter()

@router.get("/live/{office_id}")
async def get_live_queue_state(office_id: UUID, db: AsyncSession = Depends(get_db)):
    # Get latest snapshot for each service in the office
    stmt = select(QueueSnapshot).where(
        QueueSnapshot.office_id == office_id,
        QueueSnapshot.status == "ACTIVE"
    ).order_by(QueueSnapshot.timestamp.desc())
    
    result = await db.execute(stmt)
    snapshots = result.scalars().all()
    
    # Group by service to get only the most recent per service
    # Just a mock implementation of live fetching picking top
    latest = {}
    for s in snapshots:
        if s.service_id not in latest:
            latest[s.service_id] = s
            
    return {"office_id": office_id, "live_queues": list(latest.values())}

@router.post("/calculate-cost", response_model=QueueCostResponse)
async def calculate_cost(
    request: QueueCostCalculateRequest, 
    db: AsyncSession = Depends(get_db)
):
    # Base calculation metric ported from Node.js
    # Active tokens count
    stmt = select(QueueSnapshot).where(
        QueueSnapshot.office_id == request.office_id,
        QueueSnapshot.service_id == request.service_id,
        QueueSnapshot.status == "ACTIVE"
    ).order_by(QueueSnapshot.timestamp.desc())
    
    result = await db.execute(stmt)
    latest_snapshot = result.scalars().first()
    
    active_tickets_ahead = latest_snapshot.people_count if latest_snapshot else 0
    expected_queue_wait_minutes = active_tickets_ahead * 5  # 5 min avg service duration mock
    
    # Mock travel time for local hackathon testing
    # In prod, this interacts with Google Maps API or internal Graphhopper
    travel_time_minutes = 15 
    
    total_time_cost = travel_time_minutes + expected_queue_wait_minutes
    
    return QueueCostResponse(
        success=True,
        office_status="OPEN",
        travel_time_minutes=travel_time_minutes,
        expected_queue_wait_minutes=expected_queue_wait_minutes,
        total_time_cost_minutes=total_time_cost
    )

# ── Emergency Broadcast Endpoints ──────────────────────────────────────────

from app.modules.queue.models import EmergencyBroadcast, IncidentReport
from app.modules.queue.schemas import BroadcastCreate, BroadcastRead, IncidentCreate, IncidentRead, IncidentUpdate
from typing import List

@router.get("/broadcasts", response_model=List[BroadcastRead])
async def get_broadcasts(db: AsyncSession = Depends(get_db)):
    stmt = select(EmergencyBroadcast).order_by(EmergencyBroadcast.created_at.desc())
    result = await db.execute(stmt)
    return result.scalars().all()

@router.post("/broadcasts", response_model=BroadcastRead)
async def create_broadcast(broadcast_in: BroadcastCreate, db: AsyncSession = Depends(get_db)):
    broadcast = EmergencyBroadcast(**broadcast_in.model_dump())
    db.add(broadcast)
    await db.commit()
    await db.refresh(broadcast)
    return broadcast

# ── Incident Report Endpoints ──────────────────────────────────────────────

@router.get("/incidents", response_model=List[IncidentRead])
async def get_incidents(db: AsyncSession = Depends(get_db)):
    stmt = select(IncidentReport).order_by(IncidentReport.created_at.desc())
    result = await db.execute(stmt)
    return result.scalars().all()

@router.post("/incidents", response_model=IncidentRead)
async def create_incident(incident_in: IncidentCreate, db: AsyncSession = Depends(get_db)):
    incident = IncidentReport(**incident_in.model_dump(), status="pending")
    db.add(incident)
    await db.commit()
    await db.refresh(incident)
    return incident

@router.patch("/incidents/{incident_id}", response_model=IncidentRead)
async def update_incident(incident_id: UUID, incident_in: IncidentUpdate, db: AsyncSession = Depends(get_db)):
    stmt = select(IncidentReport).where(IncidentReport.id == incident_id)
    result = await db.execute(stmt)
    incident = result.scalar_one_or_none()
    if not incident:
        raise HTTPException(status_code=404, detail="Incident not found")
    
    update_data = incident_in.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(incident, field, value)
        
    await db.commit()
    await db.refresh(incident)
    return incident
