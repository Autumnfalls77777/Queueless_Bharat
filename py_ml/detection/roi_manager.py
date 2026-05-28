import cv2
import json
import numpy as np
import os
import config
from utils.logger import get_logger

logger = get_logger(__name__)

# Global variables for OpenCV mouse callback
_roi_points = []
_drawing_frame = None

def _mouse_callback(event, x, y, flags, param):
    """Internal callback for OpenCV window clicks."""
    global _roi_points, _drawing_frame
    
    if event == cv2.EVENT_LBUTTONDOWN:
        _roi_points.append([x, y])
        cv2.circle(_drawing_frame, (x, y), 5, (0, 255, 0), -1)
        if len(_roi_points) > 1:
            cv2.line(_drawing_frame, tuple(_roi_points[-2]), tuple(_roi_points[-1]), (255, 0, 0), 2)
        cv2.imshow("Select ROI", _drawing_frame)

def select_roi(frame: np.ndarray, office_id: str) -> list[list[int]]:
    """
    Opens an OpenCV window allowing user to draw a polygon.
    Returns list of [x, y] coordinate pairs and saves to config.ROI_CONFIG_PATH.
    """
    global _roi_points, _drawing_frame
    _roi_points = []
    _drawing_frame = frame.copy()
    
    cv2.namedWindow("Select ROI")
    cv2.setMouseCallback("Select ROI", _mouse_callback)
    
    instruction = "Click to add points. ENTER to confirm. R to reset."
    cv2.putText(_drawing_frame, instruction, (10, 30), cv2.FONT_HERSHEY_SIMPLEX, 0.7, (0, 255, 255), 2)
    cv2.imshow("Select ROI", _drawing_frame)
    
    while True:
        key = cv2.waitKey(1) & 0xFF
        
        if key == 13: # ENTER key
            if len(_roi_points) >= 3:
                # Close polygon
                cv2.line(_drawing_frame, tuple(_roi_points[-1]), tuple(_roi_points[0]), (255, 0, 0), 2)
                cv2.imshow("Select ROI", _drawing_frame)
                cv2.waitKey(500)
                break
            else:
                logger.warning("Need at least 3 points to form a polygon.")
                
        elif key == ord('r') or key == ord('R'):
            _roi_points = []
            _drawing_frame = frame.copy()
            cv2.putText(_drawing_frame, instruction, (10, 30), cv2.FONT_HERSHEY_SIMPLEX, 0.7, (0, 255, 255), 2)
            cv2.imshow("Select ROI", _drawing_frame)

    cv2.destroyAllWindows()
    
    # Save to JSON
    roi_config = {}
    if os.path.exists(config.ROI_CONFIG_PATH):
        try:
            with open(config.ROI_CONFIG_PATH, 'r') as f:
                roi_config = json.load(f)
        except Exception as e:
            logger.error(f"Error reading existing ROI config: {e}")
            
    roi_config[office_id] = _roi_points
    
    # Ensure directory exists before saving
    os.makedirs(os.path.dirname(config.ROI_CONFIG_PATH), exist_ok=True)
    
    try:
        with open(config.ROI_CONFIG_PATH, 'w') as f:
            json.dump(roi_config, f, indent=4)
        logger.info(f"Saved ROI for {office_id} to {config.ROI_CONFIG_PATH}")
    except Exception as e:
        logger.error(f"Failed to save ROI config: {e}")
        
    return _roi_points

def load_roi(office_id: str) -> list[list[int]] | None:
    """
    Loads ROI coordinates from config file.
    Returns None if not found.
    """
    if not os.path.exists(config.ROI_CONFIG_PATH):
        return None
        
    try:
        with open(config.ROI_CONFIG_PATH, 'r') as f:
            roi_config = json.load(f)
            return roi_config.get(office_id)
    except Exception as e:
        logger.error(f"Failed to load ROI for {office_id}: {e}")
        return None

def is_point_in_roi(point: tuple[int, int], roi_polygon: list) -> bool:
    """
    Checks if a given (x,y) point is inside the given polygon.
    """
    if not roi_polygon or len(roi_polygon) < 3:
        return True # Default to True if no valid ROI
        
    pts = np.array(roi_polygon, np.int32)
    # pointPolygonTest returns positive val if inside, negative if outside, 0 if on edge
    result = cv2.pointPolygonTest(pts, (float(point[0]), float(point[1])), False)
    return result >= 0

def get_full_frame_roi(frame: np.ndarray) -> list[list[int]]:
    """
    Returns polygon points representing the entire frame.
    """
    h, w = frame.shape[:2]
    return [[0, 0], [w, 0], [w, h], [0, h]]
