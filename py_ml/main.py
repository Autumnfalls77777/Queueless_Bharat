import argparse
import subprocess
import time
import os
import json
import cv2
import config

from utils.logger import get_logger
from utils.time_helpers import get_ist_now, to_iso_ist
from detection.video_source import VideoSource
from detection.queue_counter import QueueCounter
from analytics.wait_time_estimator import estimate_wait_time
from analytics.crowd_level_classifier import classify_crowd_level

logger = get_logger(__name__)

# ---------------------------------------------------------------------------
# Internal helper: push snapshot data to the ML API's /queue/push-snapshot
# so the backend polling worker can read it via /queue/snapshot.
# ---------------------------------------------------------------------------
def _push_to_ml_api(payload: dict):
    """Fire-and-forget POST to the ML API push endpoint."""
    try:
        import httpx
        url = f"http://{config.ML_API_HOST}:{config.ML_API_PORT}/queue/push-snapshot"
        # Replace 0.0.0.0 with localhost for outbound call
        url = url.replace("0.0.0.0", "127.0.0.1")
        with httpx.Client(timeout=3.0) as client:
            resp = client.post(url, json=payload)
            if resp.status_code not in (200, 202):
                logger.warning(f"push-snapshot returned {resp.status_code}: {resp.text}")
    except Exception as e:
        logger.warning(f"Could not push snapshot to ML API: {e}")


def run_training():
    logger.info("Running training pipeline...")
    subprocess.run(["python", "-m", "models.generate_training_data"], check=True)
    subprocess.run(["python", "-m", "models.train_model"], check=True)
    logger.info("Training complete.")

def run_demo(source: str, office_id: str, camera_id: str, office_type: str):
    logger.info(f"Starting demo for office {office_id} (Camera {camera_id}) ({office_type}) with source {source}")
    
    counter = QueueCounter(office_id, office_type)
    last_snapshot_time = time.time()
    
    # Ensure source is int if webcam
    if source.isdigit():
        source = int(source)
        
    try:
        with VideoSource(source) as vs:
            if not vs.is_opened():
                return
                
            while True:
                success, frame = vs.read_frame()
                if not success:
                    # If file ended, break (could also loop)
                    logger.info("End of video stream.")
                    break
                    
                # Process
                count_result = counter.process_frame(frame)
                
                # Show
                annotated = counter.get_annotated_frame(frame, count_result)
                cv2.imshow("Queue-less BHARAT Demo", annotated)
                
                # Save snapshot if interval elapsed
                current_time = time.time()
                if current_time - last_snapshot_time >= config.SNAPSHOT_INTERVAL_SECONDS:
                    save_snapshot(office_id, camera_id, office_type, count_result)
                    last_snapshot_time = current_time
                    
                key = cv2.waitKey(1) & 0xFF
                if key == ord('q'):
                    logger.info("Quit command received.")
                    break
    except KeyboardInterrupt:
        logger.info("Interrupted by user.")
    finally:
        cv2.destroyAllWindows()

def save_snapshot(office_id: str, camera_id: str, office_type: str, count_result: dict):
    smoothed_count = count_result.get("smoothed_count", 0)
    
    wait_info = estimate_wait_time(smoothed_count, office_type)
    crowd_info = classify_crowd_level(smoothed_count, office_type)
    
    now = get_ist_now()
    
    snapshot = {
        "office_id": office_id,
        "camera_id": camera_id,
        "office_type": office_type,
        "snapshot_timestamp": to_iso_ist(now),
        "people_in_queue": smoothed_count,
        "estimated_wait_minutes": wait_info["estimated_wait_minutes"],
        "crowd_level": crowd_info["crowd_level"],
        "crowd_level_score": crowd_info["crowd_level_score"],
        "wait_time_confidence": wait_info["wait_time_confidence"],
        "source": config.SNAPSHOT_SOURCE_CCTV
    }
    
    # Save to JSON (so the ML API /queue/snapshot can read it)
    os.makedirs(config.SNAPSHOTS_DIR, exist_ok=True)
    filename = f"snapshot_{office_id}_{camera_id}_{now.strftime('%Y%m%d%H%M%S')}.json"
    filepath = os.path.join(config.SNAPSHOTS_DIR, filename)
    
    try:
        with open(filepath, 'w') as f:
            json.dump(snapshot, f, indent=4)
        logger.info(f"Saved snapshot to {filepath}")
    except Exception as e:
        logger.error(f"Failed to save snapshot: {e}")

    # Also push to the ML API push-snapshot endpoint so the backend worker
    # can get an immediate live update without waiting for file I/O polling.
    _push_to_ml_api({
        "office_id": office_id,
        "camera_id": camera_id,
        "office_type": office_type,
        "people_in_queue": smoothed_count,
        "confidence_score": None,
    })

def main():
    parser = argparse.ArgumentParser(description="Queue-less BHARAT ML Module")
    parser.add_argument("--mode", type=str, default="api", choices=["api", "demo", "train"],
                        help="Mode to run the application in (api, demo, train)")
    parser.add_argument("--source", type=str, default=config.VIDEO_SOURCE_FILE,
                        help="Video source override (file path, 0 for webcam, RTSP URL)")
    parser.add_argument("--office-id", type=str, default="11111111-1111-1111-1111-111111111111",
                        help="Office ID to simulate (e.g., 11111111-1111-1111-1111-111111111111)")
    parser.add_argument("--camera-id", type=str, default="CAM1",
                        help="Camera ID string")
    parser.add_argument("--office-type", type=str, default="government",
                        help="Office type string")
                        
    args = parser.parse_args()
    
    if args.mode == "train":
        run_training()
    elif args.mode == "demo":
        run_demo(args.source, args.office_id, args.camera_id, args.office_type)
    else: # api
        logger.info("Starting API server...")
        import uvicorn
        uvicorn.run("api.server:app", host=config.ML_API_HOST, port=config.ML_API_PORT, reload=False)

if __name__ == "__main__":
    main()
