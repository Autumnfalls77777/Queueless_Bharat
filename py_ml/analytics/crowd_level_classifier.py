import config
from utils.logger import get_logger

logger = get_logger(__name__)

def classify_crowd_level(people_count: int, office_type: str) -> dict:
    """
    Classifies the crowd level based on the people count and office type thresholds.
    """
    if office_type not in config.CROWD_THRESHOLDS:
        logger.warning(f"Office type '{office_type}' not found in CROWD_THRESHOLDS. Defaulting to 'government'.")
        thresholds = config.CROWD_THRESHOLDS["government"]
    else:
        thresholds = config.CROWD_THRESHOLDS[office_type]
        
    low_max, moderate_max, high_max = thresholds
    
    if people_count <= low_max:
        level = "low"
        score = 1
    elif people_count <= moderate_max:
        level = "moderate"
        score = 2
    elif people_count <= high_max:
        level = "high"
        score = 3
    else:
        level = "very_high"
        score = 4
        
    return {
        "crowd_level": level,
        "crowd_level_score": score
    }
