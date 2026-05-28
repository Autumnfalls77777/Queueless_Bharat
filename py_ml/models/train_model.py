import pandas as pd
import numpy as np
from lightgbm import LGBMClassifier
from sklearn.model_selection import train_test_split
from sklearn.metrics import classification_report, accuracy_score
import joblib
import os
import config
from utils.logger import get_logger

logger = get_logger(__name__)

def train():
    logger.info("Starting model training...")
    
    if not os.path.exists(config.TRAINING_DATA_PATH):
        logger.error(f"Training data not found at {config.TRAINING_DATA_PATH}")
        return
        
    df = pd.read_csv(config.TRAINING_DATA_PATH)
    
    # Feature columns
    cat_cols = ["office_type"]
    num_cols = ["hour_slot", "day_of_week", "day_of_month", "month", 
                "is_holiday_tomorrow", "is_day_after_holiday", "is_month_end"]
                
    # One-hot encode office_type
    df_encoded = pd.get_dummies(df, columns=cat_cols)
    
    X = df_encoded.drop("crowd_level_score", axis=1)
    y = df_encoded["crowd_level_score"]
    
    # Save feature columns for inference
    feature_columns = list(X.columns)
    feature_cols_path = os.path.join(os.path.dirname(config.MODEL_PATH), "feature_columns.pkl")
    os.makedirs(os.path.dirname(config.MODEL_PATH), exist_ok=True)
    joblib.dump(feature_columns, feature_cols_path)
    logger.info(f"Saved feature columns to {feature_cols_path}")
    
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
    
    model = LGBMClassifier(
        n_estimators=200,
        learning_rate=0.05,
        num_leaves=31,
        random_state=42
    )
    
    logger.info("Training LightGBM classifier...")
    model.fit(X_train, y_train)
    
    y_pred = model.predict(X_test)
    
    acc = accuracy_score(y_test, y_pred)
    print(f"\nAccuracy on test set: {acc:.4f}")
    print("\nClassification Report:")
    print(classification_report(y_test, y_pred))
    
    joblib.dump(model, config.MODEL_PATH)
    print(f"Model saved to {config.MODEL_PATH}")

if __name__ == "__main__":
    train()
