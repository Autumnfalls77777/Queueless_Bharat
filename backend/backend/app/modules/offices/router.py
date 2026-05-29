from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from typing import List
from uuid import UUID

from app.db.session import get_db
from app.api.deps import get_current_active_superuser
from app.modules.offices.models import Office, Service
from app.modules.offices.schemas import OfficeRead, OfficeCreate, OfficeDetailRead, CameraRead, CameraCreate
from app.modules.queue.models import Camera

from sqlalchemy.orm import selectinload

router = APIRouter()

@router.get("/", response_model=List[OfficeDetailRead])
async def get_offices(skip: int = 0, limit: int = 100, db: AsyncSession = Depends(get_db)):
    stmt = select(Office).options(selectinload(Office.services)).offset(skip).limit(limit)
    result = await db.execute(stmt)
    offices = result.scalars().all()
    
    # Fetch all cameras
    cam_stmt = select(Camera)
    cam_result = await db.execute(cam_stmt)
    all_cameras = cam_result.scalars().all()
    
    # Group cameras by office_id
    from collections import defaultdict
    office_cameras = defaultdict(list)
    for cam in all_cameras:
        office_cameras[cam.office_id].append(cam)
        
    payload = []
    for o in offices:
        payload.append({
            "id": o.id,
            "name": o.name,
            "type": o.type,
            "address": o.address,
            "latitude": o.latitude,
            "longitude": o.longitude,
            "state": o.state,
            "district": o.district,
            "services": o.services,
            "cameras": office_cameras[o.id]
        })
    return payload

@router.get("/nearby", response_model=List[OfficeRead])
async def get_nearby_offices(lat: float, lng: float, radius_km: float = 10.0, db: AsyncSession = Depends(get_db)):
    stmt = select(Office).options(selectinload(Office.services))
    result = await db.execute(stmt)
    offices = result.scalars().all()
    
    # Simple bounding box / distance filter mock
    nearby = []
    for o in offices:
        if abs(o.latitude - lat) < 0.1 and abs(o.longitude - lng) < 0.1:
            nearby.append(o)
    return nearby

@router.get("/{office_id}", response_model=OfficeDetailRead)
async def get_office(office_id: UUID, db: AsyncSession = Depends(get_db)):
    stmt = select(Office).options(selectinload(Office.services)).where(Office.id == office_id)
    result = await db.execute(stmt)
    office = result.scalar_one_or_none()
    if not office:
        raise HTTPException(status_code=404, detail="Office not found")
    
    # Fetch cameras
    cam_stmt = select(Camera).where(Camera.office_id == office_id)
    cam_result = await db.execute(cam_stmt)
    cameras = cam_result.scalars().all()
    
    # Return custom detail payload
    return {
        "id": office.id,
        "name": office.name,
        "type": office.type,
        "address": office.address,
        "latitude": office.latitude,
        "longitude": office.longitude,
        "state": office.state,
        "district": office.district,
        "services": office.services,
        "cameras": cameras
    }

@router.post("/", response_model=OfficeRead, status_code=status.HTTP_201_CREATED)
async def create_office(
    office_in: OfficeCreate, 
    db: AsyncSession = Depends(get_db)
):
    office = Office(**office_in.model_dump())
    
    # Automatically generate default services based on office type
    default_services = []
    t_lower = office.type.lower()
    if "hospital" in t_lower or "clinic" in t_lower:
        default_services = [
            Service(name="General OPD Consultation", avg_time=15),
            Service(name="Emergency Checkup", avg_time=10)
        ]
    elif "rto" in t_lower or "transport" in t_lower:
        default_services = [
            Service(name="Driving License Application/Test", avg_time=20),
            Service(name="Vehicle Registration/Transfer", avg_time=15)
        ]
    elif "aadhaar" in t_lower:
        default_services = [
            Service(name="Biometric/Demographic Update", avg_time=12),
            Service(name="New Aadhaar Enrollment", avg_time=18)
        ]
    elif "bank" in t_lower:
        default_services = [
            Service(name="Cash Deposit & Withdrawal", avg_time=6),
            Service(name="Account & Loan Services", avg_time=15)
        ]
    else:
        default_services = [
            Service(name="Public Document Verification", avg_time=10),
            Service(name="Grievance Submission", avg_time=8)
        ]
        
    office.services = default_services
    db.add(office)
    await db.commit()
    await db.refresh(office)
    return office


@router.delete("/{office_id}", status_code=status.HTTP_200_OK)
async def delete_office(office_id: UUID, db: AsyncSession = Depends(get_db)):
    stmt = select(Office).where(Office.id == office_id)
    result = await db.execute(stmt)
    office = result.scalar_one_or_none()
    if not office:
        raise HTTPException(status_code=404, detail="Office not found")
    
    # Delete related cameras, snapshots, predictions, services, cctv_analytics manually or cascade
    from sqlalchemy import delete
    from app.modules.queue.models import QueueSnapshot, CrowdPrediction
    
    # Fetch cameras to delete analytics
    cam_stmt = select(Camera).where(Camera.office_id == office_id)
    cameras = (await db.execute(cam_stmt)).scalars().all()
    for cam in cameras:
        await db.execute(delete(Camera).where(Camera.id == cam.id))
        
    await db.execute(delete(QueueSnapshot).where(QueueSnapshot.office_id == office_id))
    await db.execute(delete(CrowdPrediction).where(CrowdPrediction.office_id == office_id))
    await db.execute(delete(Service).where(Service.office_id == office_id))
    await db.delete(office)
    await db.commit()
    return {"message": "Office deleted successfully"}

# ── Camera management endpoints ──

@router.get("/{office_id}/cameras", response_model=List[CameraRead])
async def get_office_cameras(office_id: UUID, db: AsyncSession = Depends(get_db)):
    stmt = select(Camera).where(Camera.office_id == office_id)
    result = await db.execute(stmt)
    return result.scalars().all()

@router.post("/{office_id}/cameras", response_model=CameraRead, status_code=status.HTTP_201_CREATED)
async def create_office_camera(office_id: UUID, camera_in: CameraCreate, db: AsyncSession = Depends(get_db)):
    # Check if a camera already exists for this office and service to prevent duplicate violations
    stmt = select(Camera).where(Camera.office_id == office_id, Camera.service_id == camera_in.service_id)
    result = await db.execute(stmt)
    existing_camera = result.scalar_one_or_none()
    if existing_camera:
        existing_camera.rtsp_url = camera_in.rtsp_url
        if camera_in.status:
            existing_camera.status = camera_in.status
        await db.commit()
        await db.refresh(existing_camera)
        return existing_camera

    camera = Camera(**camera_in.model_dump(), office_id=office_id)
    db.add(camera)
    await db.commit()
    await db.refresh(camera)
    return camera

@router.delete("/{office_id}/cameras/{camera_id}", status_code=status.HTTP_200_OK)
async def delete_office_camera(office_id: UUID, camera_id: UUID, db: AsyncSession = Depends(get_db)):
    stmt = select(Camera).where(Camera.id == camera_id)
    result = await db.execute(stmt)
    camera = result.scalar_one_or_none()
    if not camera:
        raise HTTPException(status_code=404, detail="Camera not found")
    await db.delete(camera)
    await db.commit()
    return {"message": "Camera deleted successfully"}
