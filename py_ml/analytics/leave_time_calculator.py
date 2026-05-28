from datetime import datetime, timedelta
import pytz
import config
from utils.time_helpers import get_ist_now, to_iso_ist

def calculate_leave_time(
    adjusted_travel_time_minutes: float,
    current_smoothed_count: int,
    office_type: str,
    hourly_predictions: list[dict],
    target_date_str: str
) -> dict:
    """
    Master calculator that determines when a user should leave home
    based on travel time, current queue count, and predicted crowd levels.
    """
    now = get_ist_now()
    tz = pytz.timezone(config.TIMEZONE)
    
    # Try parsing target date
    try:
        target_date = datetime.strptime(target_date_str, "%Y-%m-%d").date()
    except ValueError:
        target_date = now.date()
        
    best_hour_slot = None
    
    # 1 & 2: Find the earliest "low" crowd hour that is reachable
    for pred in hourly_predictions:
        if pred["predicted_crowd_level"] == "low":
            hour_dt = datetime.combine(target_date, datetime.min.time()).replace(hour=pred["hour_slot"])
            hour_dt = tz.localize(hour_dt)
            
            # Check if reachable
            time_needed = timedelta(minutes=adjusted_travel_time_minutes)
            if now + time_needed <= hour_dt:
                best_hour_slot = pred["hour_slot"]
                break
                
    # 6: If no "low" hour, pick "moderate"
    if best_hour_slot is None:
        for pred in hourly_predictions:
            if pred["predicted_crowd_level"] == "moderate":
                hour_dt = datetime.combine(target_date, datetime.min.time()).replace(hour=pred["hour_slot"])
                hour_dt = tz.localize(hour_dt)
                
                if now + timedelta(minutes=adjusted_travel_time_minutes) <= hour_dt:
                    best_hour_slot = pred["hour_slot"]
                    break
                    
    # Default to next hour if nothing found
    if best_hour_slot is None:
        if hourly_predictions:
            best_hour_slot = hourly_predictions[0]["hour_slot"]
        else:
            best_hour_slot = (now + timedelta(hours=1)).hour
            
    # 3 & 4: Calculate window
    best_start = datetime.combine(target_date, datetime.min.time()).replace(hour=best_hour_slot)
    best_start = tz.localize(best_start)
    best_end = best_start + timedelta(minutes=60)
    
    # 5: Calculate leave time
    recommended_leave = best_start - timedelta(minutes=adjusted_travel_time_minutes)
    
    # If the recommended leave time is in the past, adjust to now
    if recommended_leave < now:
        recommended_leave = now
        
    # 7 & 8: Alert logic
    time_until_leave = (recommended_leave - now).total_seconds() / 60.0
    leave_now_alert = (0 <= time_until_leave <= 30)
    
    if leave_now_alert:
        leave_now_reason = "Queue is at its lowest now. Leave immediately!"
    else:
        ampm = best_start.strftime("%I %p").lstrip('0')
        leave_now_reason = f"Best time to visit is at {ampm}"
        
    return {
        "recommended_leave_time": to_iso_ist(recommended_leave),
        "best_visit_window_start": to_iso_ist(best_start),
        "best_visit_window_end": to_iso_ist(best_end),
        "adjusted_travel_time_minutes": adjusted_travel_time_minutes,
        "leave_now_alert": leave_now_alert,
        "leave_now_reason": leave_now_reason,
    }
