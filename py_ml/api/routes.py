from fastapi import APIRouter, HTTPException, Query, Body, Response
from fastapi.responses import StreamingResponse
import os
import json
import glob
from typing import Optional
from pydantic import BaseModel, ValidationError

from api.schemas import (
    HealthResponse, QueueSnapshotResponse, PredictRequest,
    PredictResponse, LeaveTimeRequest, LeaveTimeResponse, HourlyPrediction
)
from utils.time_helpers import get_ist_now, to_iso_ist
import config

from analytics.crowd_surge_predictor import CrowdSurgePredictor
from analytics.traffic_processor import process_traffic_data
from analytics.leave_time_calculator import calculate_leave_time
from analytics.wait_time_estimator import estimate_wait_time
from analytics.crowd_level_classifier import classify_crowd_level
from utils.logger import get_logger
import time
import threading
import cv2
import shutil
from fastapi import UploadFile, File
from detection.video_source import VideoSource
from detection.queue_counter import QueueCounter

logger = get_logger(__name__)
router = APIRouter()

# Instantiate predictor (this will load the model)
predictor = CrowdSurgePredictor()

class CameraThreadManager:
    def __init__(self):
        self.active_threads = {} # (office_id, camera_id) -> { "thread": thread, "stop_event": Event, "source": str }
        self.latest_frames = {} # (office_id, camera_id) -> encoded JPEG bytes
        self.lock = threading.Lock()

    def start_camera(self, office_id: str, camera_id: str, office_type: str, source: str):
        key = (office_id, camera_id)
        with self.lock:
            # If already running, check if source is the same
            if key in self.active_threads:
                existing = self.active_threads[key]
                if existing["source"] == source and existing["thread"].is_alive():
                    logger.info(f"YOLO thread for office {office_id}/{camera_id} is already running with same source.")
                    return
                # If source changed, stop it first
                self._stop_camera_unlocked(office_id, camera_id)

            stop_event = threading.Event()
            thread = threading.Thread(
                target=self._run_detection,
                args=(office_id, camera_id, office_type, source, stop_event),
                daemon=True
            )
            self.active_threads[key] = {
                "thread": thread,
                "stop_event": stop_event,
                "source": source
            }
            thread.start()
            logger.info(f"Started background YOLO thread for office {office_id}/{camera_id} using source {source}")

    def stop_camera(self, office_id: str, camera_id: Optional[str] = None):
        with self.lock:
            keys = [key for key in self.active_threads if key[0] == office_id and (camera_id is None or key[1] == camera_id)]
            for key in keys:
                self._stop_camera_unlocked(key[0], key[1])

    def _stop_camera_unlocked(self, office_id: str, camera_id: str):
        key = (office_id, camera_id)
        if key in self.active_threads:
            existing = self.active_threads[key]
            existing["stop_event"].set()
            # Try to join briefly
            existing["thread"].join(timeout=1.0)
            del self.active_threads[key]
            logger.info(f"Stopped background YOLO thread for office {office_id}/{camera_id}")

    def is_running(self, office_id: str, camera_id: Optional[str] = None) -> bool:
        with self.lock:
            for (active_office_id, active_camera_id), state in self.active_threads.items():
                if active_office_id == office_id and (camera_id is None or active_camera_id == camera_id):
                    if state["thread"].is_alive():
                        return True
            return False

    def set_latest_frame(self, office_id: str, camera_id: str, frame):
        ok, buffer = cv2.imencode(".jpg", frame, [int(cv2.IMWRITE_JPEG_QUALITY), 82])
        if not ok:
            return
        with self.lock:
            self.latest_frames[(office_id, camera_id)] = buffer.tobytes()

    def get_latest_frame(self, office_id: str, camera_id: str) -> Optional[bytes]:
        with self.lock:
            return self.latest_frames.get((office_id, camera_id))

    def _run_detection(self, office_id: str, camera_id: str, office_type: str, source: str, stop_event: threading.Event):
        logger.info(f"Background thread starting for office {office_id}")
        
        # Ensure we resolve the YOLO Nano model path / download it if needed
        counter = QueueCounter(office_id, office_type)
        last_snapshot_time = 0
        
        # Resolve source string if digital (e.g. webcams)
        if isinstance(source, str) and source.isdigit():
            source = int(source)

        try:
            with VideoSource(source) as vs:
                if not vs.is_opened():
                    logger.error(f"Thread failed to open video source {source}")
                    return

                while not stop_event.is_set():
                    success, frame = vs.read_frame()
                    if not success:
                        logger.warning(f"Failed to read frame from source {source}. Ending thread.")
                        break

                    # Process the frame
                    count_result = counter.process_frame(frame)
                    smoothed_count = count_result.get("smoothed_count", 0)

                    # Store the annotated frame for the browser-hosted CCTV monitor.
                    try:
                        annotated = counter.get_annotated_frame(frame, count_result)
                        self.set_latest_frame(office_id, camera_id, annotated)
                    except Exception as e:
                        logger.warning(f"Could not encode annotated frame for {office_id}/{camera_id}: {e}")

                    # Periodic snapshot saving (every 5 seconds for responsive updates)
                    current_time = time.time()
                    if current_time - last_snapshot_time >= 5.0:
                        # Write snapshot data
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

                        # Save to JSON snapshots dir
                        os.makedirs(config.SNAPSHOTS_DIR, exist_ok=True)
                        filename = f"snapshot_{office_id}_{camera_id}_{now.strftime('%Y%m%d%H%M%S')}.json"
                        filepath = os.path.join(config.SNAPSHOTS_DIR, filename)

                        try:
                            with open(filepath, 'w') as f:
                                json.dump(snapshot, f, indent=4)
                        except Exception as e:
                            logger.error(f"Failed to write background snapshot JSON: {e}")

                        # Push immediately to ML API
                        try:
                            import httpx
                            # We can POST to local server
                            url = f"http://127.0.0.1:{config.ML_API_PORT}/queue/push-snapshot"
                            with httpx.Client(timeout=3.0) as client:
                                payload = {
                                    "office_id": office_id,
                                    "camera_id": camera_id,
                                    "office_type": office_type,
                                    "people_in_queue": smoothed_count,
                                    "confidence_score": 0.90
                                }
                                client.post(url, json=payload)
                        except Exception as e:
                            pass

                        last_snapshot_time = current_time

                    # Control frame rate a bit to avoid maxing out CPU
                    time.sleep(0.03)

        except Exception as e:
            logger.error(f"Exception in detection thread for office {office_id}: {e}")
        finally:
            logger.info(f"Background thread finished for office {office_id}")

camera_manager = CameraThreadManager()


_aggregated_count_cache = {} # office_id -> (timestamp, total_people, active_cams)

def get_aggregated_current_count(office_id: str) -> tuple[int, int]:
    """Returns (total_people_count, active_camera_count) for an office, using a 3-second cache to prevent redundant disk I/O."""
    current_time = time.time()
    if office_id in _aggregated_count_cache:
        t, total, active = _aggregated_count_cache[office_id]
        if current_time - t < 3.0:
            return total, active

    pattern = os.path.join(config.SNAPSHOTS_DIR, f"snapshot_{office_id}_*.json")
    files = glob.glob(pattern)
    if not files:
        _aggregated_count_cache[office_id] = (current_time, 0, 0)
        return 0, 0
        
    latest_per_cam = {}
    
    for file in files:
        try:
            mtime = os.path.getmtime(file)
            if current_time - mtime > 300: # ignore older than 5 mins
                continue
            
            with open(file, "r") as f:
                data = json.load(f)
                cam_id = data.get("camera_id", "default")
                if cam_id not in latest_per_cam or mtime > latest_per_cam[cam_id]['mtime']:
                    latest_per_cam[cam_id] = {
                        'mtime': mtime,
                        'count': data.get("people_in_queue", 0)
                    }
        except Exception:
            continue
            
    total = sum(cam['count'] for cam in latest_per_cam.values())
    active = len(latest_per_cam)
    _aggregated_count_cache[office_id] = (current_time, total, active)
    return total, active


@router.get("/health", response_model=HealthResponse)
def health_check():
    """Returns basic health check status."""
    return HealthResponse(
        status="ok",
        timestamp=to_iso_ist(get_ist_now())
    )

@router.get("/queue/snapshot", response_model=QueueSnapshotResponse)
def get_snapshot(office_id: str, office_type: str = Query("government")):
    """Gets the most recent queue snapshot for an office."""
    if office_type not in config.CROWD_THRESHOLDS:
        raise HTTPException(status_code=422, detail=f"Invalid office_type: {office_type}")
        
    total_people, active_cams = get_aggregated_current_count(office_id)
    # frames_sampled proxy: active cameras * rolling window frames
    frames_proxy = active_cams * config.ROLLING_WINDOW_FRAMES
    wait_info = estimate_wait_time(total_people, office_type, frames_sampled=frames_proxy)
    crowd_info = classify_crowd_level(total_people, office_type)
    source = config.SNAPSHOT_SOURCE_CCTV if active_cams > 0 else config.SNAPSHOT_SOURCE_MANUAL
    
    return QueueSnapshotResponse(
        office_id=office_id,
        snapshot_timestamp=to_iso_ist(get_ist_now()),
        people_in_queue=total_people,
        estimated_wait_minutes=wait_info["estimated_wait_minutes"],
        crowd_level=crowd_info["crowd_level"],
        wait_time_confidence=wait_info["wait_time_confidence"],
        source=source,
        ml_active=camera_manager.is_running(office_id)
    )


class PushSnapshotRequest(BaseModel):
    """Payload pushed directly from the YOLO detection pipeline."""
    office_id: str
    camera_id: str
    office_type: str
    people_in_queue: int
    confidence_score: Optional[float] = None


@router.post("/queue/push-snapshot", status_code=202)
def push_snapshot(payload: PushSnapshotRequest):
    """
    Receives a crowd count pushed from the YOLO detector (py_ml/main.py demo/api mode)
    and writes it to a snapshot JSON file so the /queue/snapshot endpoint can read it.
    This is the integration bridge: YOLO → ML API → Backend → Frontend.
    """
    now = get_ist_now()
    snapshot = {
        "office_id": payload.office_id,
        "camera_id": payload.camera_id,
        "office_type": payload.office_type,
        "snapshot_timestamp": to_iso_ist(now),
        "people_in_queue": payload.people_in_queue,
        "source": config.SNAPSHOT_SOURCE_CCTV,
        "confidence_score": payload.confidence_score,
    }
    os.makedirs(config.SNAPSHOTS_DIR, exist_ok=True)
    filename = f"snapshot_{payload.office_id}_{payload.camera_id}_{now.strftime('%Y%m%d%H%M%S')}.json"
    filepath = os.path.join(config.SNAPSHOTS_DIR, filename)
    try:
        with open(filepath, "w") as f:
            json.dump(snapshot, f, indent=4)
        logger.info(f"[push-snapshot] Saved {filepath} with count={payload.people_in_queue}")
    except Exception as e:
        logger.error(f"[push-snapshot] Failed to save snapshot: {e}")
        raise HTTPException(status_code=500, detail="Failed to save snapshot")
    return {"status": "accepted", "file": filename}


@router.post("/queue/predict", response_model=PredictResponse)
def predict_crowd(request: PredictRequest):
    """Predicts hourly crowd levels for a given day."""
    if request.office_type not in config.CROWD_THRESHOLDS:
        raise HTTPException(status_code=422, detail=f"Invalid office_type: {request.office_type}")
        
    hourly_preds_raw = predictor.predict_day(request.office_id, request.office_type, request.prediction_date)
    
    hourly_predictions = [HourlyPrediction(**p) for p in hourly_preds_raw]
    
    return PredictResponse(
        office_id=request.office_id,
        prediction_date=request.prediction_date,
        hourly_predictions=hourly_predictions
    )

@router.post("/user/leave-time", response_model=LeaveTimeResponse)
def get_leave_time(request: LeaveTimeRequest):
    """Calculates when a user should leave home based on traffic and expected crowds."""
    if request.office_type not in config.CROWD_THRESHOLDS:
        raise HTTPException(status_code=422, detail=f"Invalid office_type: {request.office_type}")
        
    # Process traffic
    traffic_info = process_traffic_data(
        distance_km=request.distance_km,
        travel_time_minutes=request.travel_time_minutes,
        traffic_delay_minutes=request.traffic_delay_minutes
    )
    
    # Predict crowd for that day
    hourly_preds = predictor.predict_day(request.office_id, request.office_type, request.target_date)
    
    # To use calculate_leave_time, we need current count.
    current_count, _ = get_aggregated_current_count(request.office_id)
            
    # Calculate leave time
    leave_info = calculate_leave_time(
        adjusted_travel_time_minutes=traffic_info["adjusted_travel_time_minutes"],
        current_smoothed_count=current_count,
        office_type=request.office_type,
        hourly_predictions=hourly_preds,
        target_date_str=request.target_date
    )
    
    return LeaveTimeResponse(
        office_id=request.office_id,
        adjusted_travel_time_minutes=leave_info["adjusted_travel_time_minutes"],
        recommended_leave_time=leave_info["recommended_leave_time"],
        best_visit_window_start=leave_info["best_visit_window_start"],
        best_visit_window_end=leave_info["best_visit_window_end"],
        leave_now_alert=leave_info["leave_now_alert"],
        leave_now_reason=leave_info["leave_now_reason"]
    )


class CameraStartRequest(BaseModel):
    office_id: str
    camera_id: str
    office_type: str
    source: str


class CameraStopRequest(BaseModel):
    office_id: str
    camera_id: Optional[str] = None


UPLOAD_DIR = os.path.join("data", "uploads")
ALLOWED_VIDEO_EXTENSIONS = {".mp4", ".webm", ".mov", ".mkv", ".avi", ".ogg"}

@router.post("/upload")
async def upload_footage(file: UploadFile = File(...)):
    try:
        ext = os.path.splitext(file.filename or "")[-1].lower()
        if ext not in ALLOWED_VIDEO_EXTENSIONS:
            raise HTTPException(status_code=400, detail=f"Unsupported file type: {ext}. Allowed: mp4, webm, mov, mkv, avi, ogg")

        os.makedirs(UPLOAD_DIR, exist_ok=True)
        import uuid as _uuid
        safe_name = f"{_uuid.uuid4().hex}{ext}"
        dest_path = os.path.join(UPLOAD_DIR, safe_name)

        with open(dest_path, "wb") as out:
            shutil.copyfileobj(file.file, out)

        served_url = f"http://localhost:8001/static/uploads/{safe_name}"
        logger.info(f"Uploaded footage: {dest_path} -> {served_url}")
        return {"status": "success", "filename": safe_name, "url": served_url, "stream_url": served_url}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to upload file: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to upload file: {str(e)}")


@router.post("/camera/start")
def start_camera_detection(payload: CameraStartRequest):
    camera_manager.start_camera(
        office_id=payload.office_id,
        camera_id=payload.camera_id,
        office_type=payload.office_type,
        source=payload.source
    )
    return {"status": "started", "office_id": payload.office_id}


@router.post("/camera/stop")
def stop_camera_detection(payload: CameraStopRequest):
    camera_manager.stop_camera(office_id=payload.office_id, camera_id=payload.camera_id)
    return {"status": "stopped", "office_id": payload.office_id}


def _placeholder_frame(office_id: str, camera_id: str) -> bytes:
    frame = 255 * (cv2.UMat(360, 640, cv2.CV_8UC3).get())
    frame[:] = (7, 16, 32)
    status = "AI feed starting..." if camera_manager.is_running(office_id, camera_id) else "AI feed offline"
    cv2.putText(frame, status, (36, 170), cv2.FONT_HERSHEY_SIMPLEX, 0.85, (255, 255, 255), 2, cv2.LINE_AA)
    cv2.putText(frame, f"{office_id[:10]} / {camera_id}", (36, 215), cv2.FONT_HERSHEY_SIMPLEX, 0.55, (180, 190, 210), 1, cv2.LINE_AA)
    ok, buffer = cv2.imencode(".jpg", frame, [int(cv2.IMWRITE_JPEG_QUALITY), 80])
    return buffer.tobytes() if ok else b""


@router.get("/camera/frame")
def camera_frame(office_id: str, camera_id: str = Query("CAM1")):
    frame = camera_manager.get_latest_frame(office_id, camera_id) or _placeholder_frame(office_id, camera_id)
    return Response(content=frame, media_type="image/jpeg")


@router.get("/camera/stream")
def camera_stream(office_id: str, camera_id: str = Query("CAM1")):
    def generate():
        boundary = b"--frame\r\nContent-Type: image/jpeg\r\nCache-Control: no-cache\r\n\r\n"
        while True:
            frame = camera_manager.get_latest_frame(office_id, camera_id) or _placeholder_frame(office_id, camera_id)
            yield boundary + frame + b"\r\n"
            time.sleep(0.2)

    return StreamingResponse(generate(), media_type="multipart/x-mixed-replace; boundary=frame")
