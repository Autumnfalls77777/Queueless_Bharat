import pandas as pd
import numpy as np
import os
import config
from utils.logger import get_logger

logger = get_logger(__name__)

def generate_data():
    """Generates synthetic training data for the crowd surge prediction model."""
    logger.info("Generating synthetic training data...")
    
    num_samples = 10000
    np.random.seed(42)
    
    office_types = list(config.AVG_SERVICE_TIME_MINUTES.keys())
    
    # Generate base features
    data = {
        "hour_slot": np.random.randint(0, 24, num_samples),
        "day_of_week": np.random.randint(0, 7, num_samples),
        "day_of_month": np.random.randint(1, 32, num_samples),
        "month": np.random.randint(1, 13, num_samples),
        "office_type": np.random.choice(office_types, num_samples),
        "is_holiday_tomorrow": np.random.choice([0, 1], num_samples, p=[0.9, 0.1]),
        "is_day_after_holiday": np.random.choice([0, 1], num_samples, p=[0.9, 0.1])
    }
    
    df = pd.DataFrame(data)
    
    # Calculate is_month_end
    df["is_month_end"] = (df["day_of_month"] >= 25).astype(int)
    
    # Generate target based on patterns
    scores = []
    
    for _, row in df.iterrows():
        base_score = 1
        
        # Hour patterns
        hour = row["hour_slot"]
        if 9 <= hour <= 11:
            base_score += 2 # morning rush
        elif 13 <= hour <= 14:
            base_score -= 1 # lunch dip
        elif 15 <= hour <= 16:
            base_score += 1 # late afternoon
        elif hour < 7 or hour > 20:
            base_score = -5 # closed or very low
            
        # Day of week patterns
        dow = row["day_of_week"]
        if dow <= 2: # Mon-Wed
            base_score += 1
        elif dow == 5: # Saturday
            base_score -= 1
        elif dow == 6: # Sunday
            base_score = -5 # usually closed
            
        # Office specific patterns
        office = row["office_type"]
        if office == "bank":
            if row["day_of_month"] == 1 or row["day_of_month"] >= 25:
                base_score += 2
        elif office == "government":
            if dow == 0 and hour < 12:
                base_score += 2 # heavy mon morning
            elif dow == 4 and hour > 14:
                base_score -= 1 # low friday afternoon
        elif office == "hospital":
            if hour < 12:
                base_score += 1
                
        # Holiday patterns
        if row["is_holiday_tomorrow"] == 1:
            base_score += 2
        elif row["is_day_after_holiday"] == 1:
            base_score += 1
            
        # Add some noise
        base_score += np.random.randint(-1, 2)
        
        # Clamp between 1 and 4
        final_score = max(1, min(4, base_score))
        
        # If it was strongly negative (closed time), force 1
        if base_score < 0:
            final_score = 1
            
        scores.append(final_score)
        
    df["crowd_level_score"] = scores
    
    # Ensure directory exists
    os.makedirs(os.path.dirname(config.TRAINING_DATA_PATH), exist_ok=True)
    
    df.to_csv(config.TRAINING_DATA_PATH, index=False)
    
    logger.info(f"Generated {num_samples} rows of training data at {config.TRAINING_DATA_PATH}")
    
    class_dist = df["crowd_level_score"].value_counts().sort_index()
    print("\nClass Distribution (Crowd Level Score):")
    print(class_dist)
    print("\nFirst 5 rows preview:")
    print(df.head())

if __name__ == "__main__":
    generate_data()
