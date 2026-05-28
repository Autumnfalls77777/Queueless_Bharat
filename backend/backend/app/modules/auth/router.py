from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from app.db.session import get_db
from app.core.security import get_password_hash, verify_otp_hash, create_access_token, create_refresh_token
from app.modules.auth.models import User, RefreshToken, RoleEnum
from app.modules.auth.schemas import SendOTPRequest, VerifyOTPRequest, Token

router = APIRouter()

@router.post("/send-otp", status_code=status.HTTP_200_OK)
async def send_otp(request: SendOTPRequest, db: AsyncSession = Depends(get_db)):
    # 1. Look up user by phone, if not found create VERIFIED_USER base
    # (Since this is queue-less bharat, citizens use phone to log in)
    stmt = select(User).where(User.phone_number == request.phone_number)
    result = await db.execute(stmt)
    user = result.scalar_one_or_none()

    if not user:
        user = User(
            phone_number=request.phone_number,
            role=RoleEnum.VERIFIED_USER
        )
        db.add(user)
        await db.commit()
        await db.refresh(user)
    
    # 2. Mock OTP generation (always 1234 for hackathon demo purposes)
    otp = "1234"
    hashed_otp = get_password_hash(otp)
    
    # 3. Save hash
    user.hashed_verification_token = hashed_otp
    await db.commit()

    # In production, call SMS gateway here.
    return {"message": "OTP sent successfully. (Use 1234 for demo)"}

@router.post("/verify-otp", response_model=Token)
async def verify_otp(request: VerifyOTPRequest, db: AsyncSession = Depends(get_db)):
    stmt = select(User).where(User.phone_number == request.phone_number)
    result = await db.execute(stmt)
    user = result.scalar_one_or_none()

    if not user or not user.hashed_verification_token:
        raise HTTPException(status_code=400, detail="Invalid phone number or OTP not requested")
        
    if not verify_otp_hash(request.otp, user.hashed_verification_token):
        raise HTTPException(status_code=400, detail="Invalid OTP")
        
    # Clear the OTP token once used
    user.hashed_verification_token = None
    
    access_token = create_access_token(subject=str(user.id), role=user.role)
    refresh_token_str = create_refresh_token(subject=str(user.id))
    
    # Save Refresh Token in DB
    from datetime import datetime, timedelta, timezone
    from app.core.config import settings
    rt = RefreshToken(
        user_id=user.id,
        token=refresh_token_str,
        expires_at=datetime.now(timezone.utc) + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS)
    )
    db.add(rt)
    await db.commit()

    return {
        "access_token": access_token,
        "token_type": "bearer",
        "refresh_token": refresh_token_str
    }

@router.post("/refresh", response_model=Token)
async def refresh_token(db: AsyncSession = Depends(get_db)):
    # To be implemented completely
    raise HTTPException(status_code=501, detail="Refresh logic to be implemented")
