import pandas as pd
import numpy as np
import joblib
from datetime import datetime
import os
import pytz
import config
from utils.time_helpers import get_ist_now
from utils.logger import get_logger

logger = get_logger(__name__)

class CrowdSurgePredictor:
    def __init__(self):
        self.label_mapping = {1: "low", 2: "moderate", 3: "high", 4: "very_high"}
        
        try:
            self.model = joblib.load(config.MODEL_PATH)
            feature_cols_path = os.path.join(os.path.dirname(config.MODEL_PATH), "feature_columns.pkl")
            self.feature_columns = joblib.load(feature_cols_path)
            logger.info(f"Successfully loaded model from {config.MODEL_PATH}")
        except Exception as e:
            logger.error(f"Failed to load model or feature columns: {e}")
            self.model = None
            self.feature_columns = None

    # Rule-based rush-hour pattern used when model is not yet trained
    _RUSH_HOUR_PATTERN = {
        # hour: crowd_level
        7: "low", 8: "moderate", 9: "high", 10: "high",
        11: "moderate", 12: "low", 13: "low", 14: "moderate",
        15: "high", 16: "high", 17: "moderate", 18: "low",
        19: "low", 20: "low"
    }

    def _rule_based_fallback(self, target_date_str: str) -> list[dict]:
        """Returns a rule-based rush-hour prediction when the model is unavailable."""
        logger.warning("Using rule-based fallback predictions (model not trained yet).")
        predictions = []
        try:
            target_date = datetime.strptime(target_date_str, "%Y-%m-%d")
            # Government offices closed on Sunday (weekday 6)
            if target_date.weekday() == 6:
                return [
                    {"hour_slot": h, "predicted_crowd_level": "low", "prediction_confidence": 0.99}
                    for h in range(7, 21)
                ]
        except ValueError:
            pass

        for hour, level in self._RUSH_HOUR_PATTERN.items():
            predictions.append({
                "hour_slot": hour,
                "predicted_crowd_level": level,
                "prediction_confidence": 0.60  # honest low confidence for fallback
            })
        return predictions

    def predict_day(self, office_id: str, office_type: str, target_date_str: str) -> list[dict]:
        """
        Predicts crowd levels for hours 7-20 on the given target date.
        Falls back to rule-based rush-hour pattern if model is not trained yet.
        """
        if self.model is None or self.feature_columns is None:
            return self._rule_based_fallback(target_date_str)
            
        try:
            # Parse target date
            target_date = datetime.strptime(target_date_str, "%Y-%m-%d")
        except ValueError:
            logger.error(f"Invalid date format: {target_date_str}. Expected YYYY-MM-DD.")
            return []
            
        day_of_week = target_date.weekday()
        day_of_month = target_date.day
        month = target_date.month
        is_month_end = 1 if day_of_month >= 25 else 0
        
        predictions = []
        
        for hour in range(7, 21): # 7 AM to 8 PM
            # Build feature dictionary
            features = {
                "hour_slot": hour,
                "day_of_week": day_of_week,
                "day_of_month": day_of_month,
                "month": month,
                "is_holiday_tomorrow": 0, # Simplified for hackathon
                "is_day_after_holiday": 0, # Simplified for hackathon
                "is_month_end": is_month_end
            }
            
            # One-hot encode office type (match training features)
            for col in self.feature_columns:
                if col.startswith("office_type_"):
                    expected_type = col.replace("office_type_", "")
                    features[col] = 1 if office_type == expected_type else 0
                    
            # Ensure all expected columns are present
            feature_vector = {col: features.get(col, 0) for col in self.feature_columns}
            df = pd.DataFrame([feature_vector])
            
            try:
                # Predict probabilities
                probs = self.model.predict_proba(df)[0]
                pred_class = self.model.classes_[np.argmax(probs)]
                confidence = float(np.max(probs))
                
                predictions.append({
                    "hour_slot": hour,
                    "predicted_crowd_level": self.label_mapping.get(pred_class, "moderate"),
                    "prediction_confidence": confidence
                })
            except Exception as e:
                logger.error(f"Prediction failed for hour {hour}: {e}")
                
        return predictions

    def predict_single_hour(self, office_type: str, hour_slot: int) -> dict:
        """
        Predicts crowd level for a single hour based on the current date.
        """
        now = get_ist_now()
        target_date_str = now.strftime("%Y-%m-%d")
        
        preds = self.predict_day("internal", office_type, target_date_str)
        for p in preds:
            if p["hour_slot"] == hour_slot:
                return p
                
        return {}
