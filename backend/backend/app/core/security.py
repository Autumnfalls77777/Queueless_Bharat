import hmac
import hashlib
import secrets
from datetime import datetime, timedelta, timezone
from typing import Any, Union
from jose import jwt
from app.core.config import settings

# We use HMAC-SHA256 instead of bcrypt for OTP hashing.
# Reason: bcrypt has a hard 72-byte limit and passlib's internal self-test
# triggers it on newer bcrypt library versions. For short numeric OTPs,
# HMAC-SHA256 with a server-side secret is cryptographically appropriate.
_OTP_SECRET = settings.SECRET_KEY.encode()

def get_password_hash(otp: str) -> str:
    """HMAC-SHA256 hash of OTP using server secret."""
    return hmac.new(_OTP_SECRET, otp.encode(), hashlib.sha256).hexdigest()

def verify_otp_hash(plain_otp: str, hashed_otp: str) -> bool:
    """Constant-time HMAC comparison."""
    expected = get_password_hash(plain_otp)
    return hmac.compare_digest(expected, hashed_otp)

def create_access_token(subject: Union[str, Any], role: str, expires_delta: timedelta = None) -> str:
    if expires_delta:
        expire = datetime.now(timezone.utc) + expires_delta
    else:
        expire = datetime.now(timezone.utc) + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode = {"exp": expire, "sub": str(subject), "role": role}
    return jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)

def create_refresh_token(subject: Union[str, Any]) -> str:
    expire = datetime.now(timezone.utc) + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS)
    to_encode = {"exp": expire, "sub": str(subject), "type": "refresh"}
    return jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)
