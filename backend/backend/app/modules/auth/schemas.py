from pydantic import BaseModel, ConfigDict, Field
from uuid import UUID
from datetime import datetime
from typing import Optional
from app.modules.auth.models import RoleEnum

class UserBase(BaseModel):
    phone_number: Optional[str] = None
    email: Optional[str] = None
    display_name: Optional[str] = None
    role: RoleEnum = RoleEnum.ANONYMOUS

class UserCreate(UserBase):
    pass

class UserRead(UserBase):
    id: UUID
    is_active: bool
    created_at: datetime
    
    model_config = ConfigDict(from_attributes=True)

class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    refresh_token: str

class LoginRequest(BaseModel):
    email: str
    password: str

class UserResponse(BaseModel):
    id: UUID
    email: Optional[str] = None
    name: Optional[str] = None
    phone_number: Optional[str] = None
    role: RoleEnum
    is_active: bool

    model_config = ConfigDict(from_attributes=True)

class LoginResponse(Token):
    token: str
    user: UserResponse

class TokenPayload(BaseModel):
    sub: Optional[str] = None
    role: Optional[str] = None

class SendOTPRequest(BaseModel):
    phone_number: str

class VerifyOTPRequest(BaseModel):
    phone_number: str
    otp: str # For hackathon, any 4 digit or hardcoded 1234
    
class RefreshTokenRequest(BaseModel):
    refresh_token: str
