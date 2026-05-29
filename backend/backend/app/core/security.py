import hmac
import hashlib
import secrets
import base64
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

def get_user_password_hash(password: str) -> str:
    """PBKDF2-HMAC password hash using only the Python standard library."""
    salt = secrets.token_bytes(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode(), salt, 210_000)
    return "pbkdf2_sha256$210000$%s$%s" % (
        base64.b64encode(salt).decode(),
        base64.b64encode(digest).decode(),
    )

def verify_user_password(password: str, password_hash: str | None) -> bool:
    if not password_hash:
        return False
    try:
      algorithm, iterations, salt_b64, digest_b64 = password_hash.split("$", 3)
      if algorithm != "pbkdf2_sha256":
          return False
      salt = base64.b64decode(salt_b64)
      expected = base64.b64decode(digest_b64)
      actual = hashlib.pbkdf2_hmac("sha256", password.encode(), salt, int(iterations))
      return hmac.compare_digest(actual, expected)
    except Exception:
      return False

def create_access_token(subject: Union[str, Any], role: str, expires_delta: timedelta = None) -> str:
    if expires_delta:
        expire = datetime.now(timezone.utc) + expires_delta
    else:
        expire = datetime.now(timezone.utc) + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    role_value = role.value if hasattr(role, "value") else str(role)
    to_encode = {"exp": expire, "sub": str(subject), "role": role_value}
    return jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)

def create_refresh_token(subject: Union[str, Any]) -> str:
    expire = datetime.now(timezone.utc) + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS)
    to_encode = {"exp": expire, "sub": str(subject), "type": "refresh"}
    return jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)
