from pydantic import BaseModel, ConfigDict
from uuid import UUID
from datetime import datetime
from app.modules.tokens.models import TokenStatusEnum

class TokenBookRequest(BaseModel):
    office_id: UUID
    service_id: UUID

class VirtualTokenRead(BaseModel):
    id: UUID
    office_id: UUID
    service_id: UUID
    token_number: str
    status: TokenStatusEnum
    expires_at: datetime
    created_at: datetime
    
    model_config = ConfigDict(from_attributes=True)
