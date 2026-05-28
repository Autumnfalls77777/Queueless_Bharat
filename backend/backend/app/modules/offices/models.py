from sqlalchemy import Column, String, Float, Integer, ForeignKey, DateTime
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
import uuid
from datetime import datetime
from app.db.session import Base

class Office(Base):
    __tablename__ = "offices"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name = Column(String, nullable=False)
    type = Column(String, nullable=False) # RTO, Aadhaar_Centre, Bank
    address = Column(String, nullable=False)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    state = Column(String, nullable=False)
    district = Column(String, nullable=False)
    
    # Relationships
    services = relationship("Service", back_populates="office", cascade="all, delete-orphan")
    snapshots = relationship("QueueSnapshot", back_populates="office")
    predictions = relationship("CrowdPrediction", back_populates="office")

class Service(Base):
    __tablename__ = "services"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    office_id = Column(UUID(as_uuid=True), ForeignKey("offices.id", ondelete="CASCADE"), nullable=False)
    name = Column(String, nullable=False)
    avg_time = Column(Integer, nullable=False) # Average service time in minutes
    
    office = relationship("Office", back_populates="services")
    snapshots = relationship("QueueSnapshot", back_populates="service")

class StateHolidayCalendar(Base):
    __tablename__ = "state_holiday_calendar"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    state = Column(String, nullable=False)
    date = Column(String, nullable=False) # YYYY-MM-DD
    holiday_name = Column(String, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
