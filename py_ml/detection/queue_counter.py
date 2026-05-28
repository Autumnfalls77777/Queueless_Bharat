import numpy as np
import cv2
from collections import deque
import config
from utils.logger import get_logger
from detection.people_detector import PeopleDetector
from detection.roi_manager import load_roi, is_point_in_roi, get_full_frame_roi

logger = get_logger(__name__)

class QueueCounter:
    """
    Main queue counting module. Combines PeopleDetector and ROI manager
    to count people inside the queue area and smooths the count.
    """
    def __init__(self, office_id: str, office_type: str):
        self.office_id = office_id
        self.office_type = office_type
        
        self.detector = PeopleDetector()
        
        self.roi_polygon = load_roi(office_id)
        if not self.roi_polygon:
            logger.warning(f"No ROI found for office {office_id}. Using full frame.")
            # We don't have the frame yet, so we'll set it on the first process_frame call
            self.roi_polygon = None
            
        self.rolling_counts = deque(maxlen=config.ROLLING_WINDOW_FRAMES)
        
    def process_frame(self, frame: np.ndarray) -> dict:
        """
        Runs detection and counts people within ROI.
        Smooths count over rolling window.
        """
        if self.roi_polygon is None:
            self.roi_polygon = get_full_frame_roi(frame)
            
        detection_result = self.detector.detect(frame)
        
        roi_count = 0
        roi_boxes = []
        outside_boxes = []
        
        for box in detection_result["bounding_boxes"]:
            x1, y1, x2, y2 = box
            center_x = (x1 + x2) // 2
            center_y = (y1 + y2) // 2
            
            if is_point_in_roi((center_x, center_y), self.roi_polygon):
                roi_count += 1
                roi_boxes.append(box)
            else:
                outside_boxes.append(box)
                
        self.rolling_counts.append(roi_count)
        
        smoothed_count = 0
        if len(self.rolling_counts) > 0:
            smoothed_count = round(sum(self.rolling_counts) / len(self.rolling_counts))
            
        return {
            "raw_count": detection_result["raw_count"],
            "roi_count": roi_count,
            "smoothed_count": smoothed_count,
            "roi_boxes": roi_boxes,
            "outside_boxes": outside_boxes
        }
        
    def get_annotated_frame(self, frame: np.ndarray, count_result: dict) -> np.ndarray:
        """
        Draws ROI polygon, boxes (green for inside, gray for outside), and count overlay.
        """
        annotated = frame.copy()
        
        # Draw ROI polygon
        if self.roi_polygon:
            pts = np.array(self.roi_polygon, np.int32)
            pts = pts.reshape((-1, 1, 2))
            cv2.polylines(annotated, [pts], isClosed=True, color=(255, 0, 0), thickness=2)
            
        # Draw outside boxes
        for box in count_result.get("outside_boxes", []):
            x1, y1, x2, y2 = box
            cv2.rectangle(annotated, (x1, y1), (x2, y2), (128, 128, 128), 1)
            
        # Draw inside boxes
        for box in count_result.get("roi_boxes", []):
            x1, y1, x2, y2 = box
            cv2.rectangle(annotated, (x1, y1), (x2, y2), (0, 255, 0), 2)
            
        # Draw count text
        smoothed = count_result.get("smoothed_count", 0)
        text = f"Queue: {smoothed} people"
        cv2.putText(annotated, text, (10, 40), cv2.FONT_HERSHEY_SIMPLEX, 1, (0, 0, 255), 2)
        
        return annotated
