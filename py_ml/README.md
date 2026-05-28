# Queue-less BHARAT — Python ML Module

This is the standalone Machine Learning module for "Queue-less BHARAT" — a civic-tech system that predicts waiting times at Indian government offices, hospitals, banks, and railway counters using CCTV camera feeds and machine learning.

This module processes video feeds using YOLOv8 to count people in a queue, estimates waiting times based on historical service times, and uses a LightGBM ML model to predict crowd surges for the rest of the day.

## Prerequisites
- Python 3.10+
- pip

## Installation Steps
1. Navigate to this directory
2. Install dependencies:
```bash
pip install -r requirements.txt
```

## First-time Setup
1. **Train the ML model**: Generate synthetic training data and train the LightGBM crowd surge predictor.
```bash
python main.py --mode train
```

2. **Select ROI on a video (Optional)**: If you want to define a specific counting region for a camera feed.
```bash
python detection/roi_manager.py
# (Edit the script or run with custom arguments to point to your video file)
```

## Running Modes

- **Train the model**: `python main.py --mode train`
- **Demo mode (shows video with bounding boxes)**: `python main.py --mode demo --source data/sample_footage/sample_queue.mp4`
- **Start the API Server**: `python main.py --mode api`

## API Endpoints Summary

The server runs on `http://localhost:8001` by default.

| Method | Path | Description |
|---|---|---|
| GET | `/health` | Server alive check |
| GET | `/queue/snapshot` | Current count, wait time, crowd level |
| POST | `/queue/predict` | Crowd prediction for a day (hourly) |
| POST | `/user/leave-time` | Calculates when user should leave based on traffic & queues |

## Integration with Backend

The backend (Node.js/FastAPI) calls `http://localhost:8001` to pull data from this module. 
This ML module does **not** make any outbound requests to the backend (pull model, not push).

For teammates: please refer to the `SHARED_VARIABLES_CONTRACT.md` file for exact JSON structures and naming conventions used in these API endpoints.
