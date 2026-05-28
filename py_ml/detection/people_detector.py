import numpy as np
import cv2
from ultralytics import YOLO
import config
from utils.logger import get_logger

logger = get_logger(__name__)

class PeopleDetector:
    """
    YOLOv8 wrapper for detecting people in a video frame.
    """
    def __init__(self):
        try:
            logger.info(f"Loading YOLO model: {config.YOLO_MODEL_NAME}")
            self.model = YOLO(config.YOLO_MODEL_NAME)
        except Exception as e:
            logger.error(f"Failed to load YOLO model {config.YOLO_MODEL_NAME}: {e}")
            raise RuntimeError(f"YOLO model load failed: {e}")

    def detect(self, frame: np.ndarray) -> dict:
        """
        Runs inference on one frame.
        Returns a dict:
        {
            "raw_count": int,
            "bounding_boxes": list, # [x1, y1, x2, y2]
            "confidences": list
        }
        """
        results = self.model(frame, classes=[config.PERSON_CLASS_ID], conf=config.YOLO_CONFIDENCE_THRESHOLD, verbose=False)
        
        boxes = []
        confidences = []
        
        # Results is a list (since batch processing is possible), we take the first element
        if len(results) > 0:
            result = results[0]
            for box in result.boxes:
                # Get coordinates as integers
                x1, y1, x2, y2 = map(int, box.xyxy[0].tolist())
                conf = float(box.conf[0])
                
                boxes.append([x1, y1, x2, y2])
                confidences.append(conf)
                
        return {
            "raw_count": len(boxes),
            "bounding_boxes": boxes,
            "confidences": confidences
        }

    def draw_detections(self, frame: np.ndarray, detection_result: dict) -> np.ndarray:
        """
        Draws green bounding boxes and count label on frame.
        Returns the annotated frame.
        """
        annotated = frame.copy()
        
        # Draw boxes
        for box, conf in zip(detection_result["bounding_boxes"], detection_result["confidences"]):
            x1, y1, x2, y2 = box
            cv2.rectangle(annotated, (x1, y1), (x2, y2), (0, 255, 0), 2)
            cv2.putText(annotated, f"Person {conf:.2f}", (x1, max(0, y1 - 10)), 
                        cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 255, 0), 2)
                        
        # Draw count
        count = detection_result["raw_count"]
        cv2.putText(annotated, f"Detected: {count}", (10, 30), 
                    cv2.FONT_HERSHEY_SIMPLEX, 1, (0, 0, 255), 2)
                    
        return annotated
