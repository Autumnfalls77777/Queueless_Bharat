import config

def estimate_wait_time(people_in_queue: int, office_type: str, frames_sampled: int = 10) -> dict:
    """
    Estimates the wait time based on the number of people in queue
    and the average service time per person for the given office type.
    """
    avg_service_time = config.AVG_SERVICE_TIME_MINUTES.get(office_type, 8.0)
    
    if people_in_queue == 0:
        estimated_wait = 0.0
    else:
        estimated_wait = round(people_in_queue * avg_service_time, 1)
        
    if frames_sampled >= 10:
        confidence = "high"
    elif frames_sampled >= 5:
        confidence = "medium"
    else:
        confidence = "low"
        
    return {
        "estimated_wait_minutes": estimated_wait,
        "avg_service_time_per_person": avg_service_time,
        "wait_time_confidence": confidence,
    }
