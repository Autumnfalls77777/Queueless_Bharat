from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from uuid import UUID
from datetime import datetime, timedelta, timezone
from typing import List

from app.db.session import get_db
from app.api.deps import get_current_user
from app.modules.auth.models import User
from app.modules.tokens.models import VirtualToken, TokenStatusEnum
from app.modules.tokens.schemas import VirtualTokenRead, TokenBookRequest
from app.modules.offices.models import Office, Service

router = APIRouter()

@router.post("/book", response_model=VirtualTokenRead, status_code=status.HTTP_201_CREATED)
async def book_token(
    request: TokenBookRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Verify office and service
    stmt_office = select(Office).where(Office.id == request.office_id)
    office = (await db.execute(stmt_office)).scalar_one_or_none()
    if not office:
        raise HTTPException(status_code=404, detail="Office not found")
        
    stmt_service = select(Service).where(Service.id == request.service_id)
    service = (await db.execute(stmt_service)).scalar_one_or_none()
    if not service:
        raise HTTPException(status_code=404, detail="Service not found")

    # Anti-overbooking check: find existing active token
    stmt_existing = select(VirtualToken).where(
        VirtualToken.user_id == current_user.id,
        VirtualToken.status == TokenStatusEnum.BOOKED
    )
    existing = (await db.execute(stmt_existing)).scalar_one_or_none()
    if existing:
        raise HTTPException(status_code=400, detail="User already has an active token.")

    # Generate token number
    token_str = f"TKN-{str(current_user.id)[:4]}-{str(datetime.utcnow().timestamp()).replace('.', '')[-6:]}"
    
    expires_at = datetime.now(timezone.utc) + timedelta(hours=2) # 2 hours grace period 
    
    token = VirtualToken(
        user_id=current_user.id,
        office_id=request.office_id,
        service_id=request.service_id,
        token_number=token_str,
        status=TokenStatusEnum.BOOKED,
        expires_at=expires_at
    )
    
    db.add(token)
    await db.commit()
    await db.refresh(token)
    
    # In production: Background task to notify user
    return token

@router.get("/my", response_model=List[VirtualTokenRead])
async def get_my_tokens(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    stmt = select(VirtualToken).where(VirtualToken.user_id == current_user.id)
    result = await db.execute(stmt)
    return result.scalars().all()

@router.post("/cancel/{token_id}")
async def cancel_token(
    token_id: UUID, 
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    stmt = select(VirtualToken).where(VirtualToken.id == token_id)
    token = (await db.execute(stmt)).scalar_one_or_none()
    
    if not token or token.user_id != current_user.id:
        raise HTTPException(status_code=404, detail="Token not found or unauthorized")
    
    token.status = TokenStatusEnum.CANCELLED
    await db.commit()
    
    return {"message": "Token cancelled successfully."}
