"""
Configuration settings for the Queue-less BHARAT ML module.
Contains all tunable constants and configuration values.
"""

# Server
ML_API_PORT = 8001
ML_API_HOST = "0.0.0.0"
TIMEZONE = "Asia/Kolkata"

# Video source options
VIDEO_SOURCE_WEBCAM = 0          # integer — webcam index
VIDEO_SOURCE_FILE = "data/sample_footage/sample_queue.mp4"
VIDEO_SOURCE_RTSP = ""           # fill with actual RTSP URL in production

# Detection settings
YOLO_MODEL_NAME = "yolov8n.pt"   # nano model — fastest for hackathon
YOLO_CONFIDENCE_THRESHOLD = 0.4  # min confidence to count a detection
PERSON_CLASS_ID = 0              # YOLO class ID for "person"
ROLLING_WINDOW_FRAMES = 10       # frames for smoothing count
SNAPSHOT_INTERVAL_SECONDS = 60   # how often to save a snapshot

# Crowd level thresholds per office_type
# Format: { office_type: (low_max, moderate_max, high_max) }
# "very_high" = anything above high_max
CROWD_THRESHOLDS = {
    "government": (5, 15, 30),
    "bank": (8, 20, 35),
    "hospital": (10, 25, 50),
    "railway": (15, 35, 60),
    "post_office": (5, 12, 25),
    "rto": (8, 18, 35),
}

# Average service time per person in minutes, per office_type
AVG_SERVICE_TIME_MINUTES = {
    "government": 8.0,
    "bank": 5.0,
    "hospital": 15.0,
    "railway": 3.0,
    "post_office": 6.0,
    "rto": 12.0,
}

# File paths
ROI_CONFIG_PATH = "data/roi_config.json"
SNAPSHOTS_DIR = "data/snapshots/"
TRAINING_DATA_PATH = "data/training_data.csv"
MODEL_PATH = "models/crowd_model.pkl"

# API literal strings (must match backend contract)
SNAPSHOT_SOURCE_CCTV = "cctv"
SNAPSHOT_SOURCE_MANUAL = "manual"
