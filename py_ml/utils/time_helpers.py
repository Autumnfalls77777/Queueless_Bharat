from datetime import datetime
import pytz

def get_ist_now() -> datetime:
    """
    Returns current datetime in IST timezone (Asia/Kolkata).
    """
    tz = pytz.timezone('Asia/Kolkata')
    return datetime.now(tz)

def to_iso_ist(dt: datetime) -> str:
    """
    Converts any datetime to ISO 8601 string with +05:30 offset.
    Example: '2025-08-15T10:30:00+05:30'
    """
    tz = pytz.timezone('Asia/Kolkata')
    
    # If the datetime is naive, localize it to IST
    if dt.tzinfo is None:
        dt = tz.localize(dt)
    else:
        # Otherwise, convert it to IST
        dt = dt.astimezone(tz)
        
    return dt.isoformat()

def get_hour_slot(dt: datetime) -> int:
    """
    Returns the 0-23 hour from a datetime.
    """
    return dt.hour

def get_day_of_week(dt: datetime) -> int:
    """
    Returns 0=Monday to 6=Sunday from a datetime.
    """
    return dt.weekday()

def get_day_of_month(dt: datetime) -> int:
    """
    Returns 1-31 (the day of the month) from a datetime.
    """
    return dt.day

def get_month(dt: datetime) -> int:
    """
    Returns 1-12 (the month) from a datetime.
    """
    return dt.month
