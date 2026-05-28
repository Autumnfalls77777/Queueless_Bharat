def process_traffic_data(distance_km: float, travel_time_minutes: float, traffic_delay_minutes: float) -> dict:
    """
    Processes incoming traffic data from backend to determine adjusted travel time
    and traffic severity.
    """
    adjusted_travel_time_minutes = travel_time_minutes + traffic_delay_minutes
    
    if traffic_delay_minutes < 5:
        severity = "clear"
    elif traffic_delay_minutes <= 15:
        severity = "moderate"
    else:
        severity = "heavy"
        
    return {
        "distance_km": distance_km,
        "travel_time_minutes": travel_time_minutes,
        "traffic_delay_minutes": traffic_delay_minutes,
        "adjusted_travel_time_minutes": adjusted_travel_time_minutes,
        "traffic_severity": severity,
    }
