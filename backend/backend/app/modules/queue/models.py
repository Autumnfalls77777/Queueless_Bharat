import enum
from sqlalchemy import Column, String, Integer, Float, Boolean, DateTime, Enum, ForeignKey
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
import uuid
from datetime import datetime
from app.db.session import Base

class QueueSourceEnum(str, enum.Enum):
    CV = "CV"
    MANUAL = "MANUAL"

class PredictionLevelEnum(str, enum.Enum):
    LOW = "LOW"
    MODERATE = "MODERATE"
    HIGH = "HIGH"
    VERY_HIGH = "VERY_HIGH"

class CameraStatusEnum(str, enum.Enum):
    ONLINE = "ONLINE"
    OFFLINE = "OFFLINE"
    MAINTENANCE = "MAINTENANCE"

class QueueSnapshot(Base):
    __tablename__ = "queue_snapshots"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    office_id = Column(UUID(as_uuid=True), ForeignKey("offices.id"), nullable=False)
    service_id = Column(UUID(as_uuid=True), ForeignKey("services.id"), nullable=False)
    timestamp = Column(DateTime, default=datetime.utcnow)
    people_count = Column(Integer, default=0)
    estimated_wait_min = Column(Integer, default=0)
    source = Column(Enum(QueueSourceEnum), default=QueueSourceEnum.MANUAL)
    confidence_score = Column(Float, nullable=True) # For YOLOv8
    identity_hash = Column(String, nullable=True)
    queue_number = Column(Integer, nullable=True)
    status = Column(String, default="ACTIVE")
    created_at = Column(DateTime, default=datetime.utcnow)

    office = relationship("Office", back_populates="snapshots")
    service = relationship("Service", back_populates="snapshots")

class CrowdPrediction(Base):
    __tablename__ = "crowd_predictions"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    office_id = Column(UUID(as_uuid=True), ForeignKey("offices.id"), nullable=False)
    date = Column(DateTime, nullable=False)
    hour_slot = Column(Integer, nullable=False) # 0-23
    predicted_level = Column(Enum(PredictionLevelEnum), nullable=False)
    confidence_score = Column(Float, nullable=True)
    estimated_wait = Column(Integer, nullable=True)

    office = relationship("Office", back_populates="predictions")

class Camera(Base):
    __tablename__ = "cameras"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    office_id = Column(UUID(as_uuid=True), nullable=False)
    service_id = Column(UUID(as_uuid=True), nullable=False)
    rtsp_url = Column(String, nullable=False)
    status = Column(Enum(CameraStatusEnum, name="camera_status_enum"), default=CameraStatusEnum.ONLINE)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    analytics = relationship("CctvAnalytics", back_populates="camera", cascade="all, delete-orphan")

class CctvAnalytics(Base):
    __tablename__ = "cctv_analytics"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    camera_id = Column(UUID(as_uuid=True), ForeignKey("cameras.id", ondelete="CASCADE"), nullable=False)
    detected_headcount = Column(Integer, nullable=False)
    anomaly_flag = Column(Boolean, default=False)
    recorded_at = Column(DateTime, default=datetime.utcnow)

    camera = relationship("Camera", back_populates="analytics")

class EmergencyBroadcast(Base):
    __tablename__ = "emergency_broadcasts"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    title = Column(String, nullable=False)
    message = Column(String, nullable=False)
    region = Column(String, nullable=False)
    hazard_type = Column(String, nullable=False) # overcrowding, road_closure, hazard, weather
    priority = Column(String, nullable=False) # low, medium, high, critical
    active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)

class IncidentReport(Base):
    __tablename__ = "incident_reports"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    category = Column(String, nullable=False) # overcrowding, pothole, corruption, unsafe_road, emergency
    description = Column(String, nullable=False)
    severity = Column(String, default="medium") # low, medium, high
    status = Column(String, default="pending") # pending, approved, rejected, resolved
    location = Column(String, nullable=False)
    image_url = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
