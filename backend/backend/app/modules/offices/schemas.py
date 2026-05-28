from pydantic import BaseModel, ConfigDict
from uuid import UUID
from typing import List, Optional

class ServiceBase(BaseModel):
    name: str
    avg_time: int

class ServiceCreate(ServiceBase):
    pass

class ServiceRead(ServiceBase):
    id: UUID
    office_id: UUID
    
    model_config = ConfigDict(from_attributes=True)

class OfficeBase(BaseModel):
    name: str
    type: str # RTO, Aadhaar_Centre, Bank
    address: str
    latitude: float
    longitude: float
    state: str
    district: str

class OfficeCreate(OfficeBase):
    pass

class OfficeRead(OfficeBase):
    id: UUID
    services: List[ServiceRead] = []
    
    model_config = ConfigDict(from_attributes=True)

class CameraBase(BaseModel):
    service_id: UUID
    rtsp_url: str
    status: Optional[str] = "ONLINE"

class CameraCreate(CameraBase):
    pass

class CameraRead(CameraBase):
    id: UUID
    office_id: UUID
    
    model_config = ConfigDict(from_attributes=True)

class OfficeDetailRead(OfficeRead):
    cameras: List[CameraRead] = []

