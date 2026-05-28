import cv2
import config
from utils.logger import get_logger

logger = get_logger(__name__)

class VideoSource:
    """
    Handles video input from various sources (webcam, file, RTSP).
    Can be used as a context manager.
    """
    def __init__(self, source=None):
        if source is None:
            self.source = config.VIDEO_SOURCE_FILE
        else:
            self.source = source
            
        self.cap = None

    def open(self) -> bool:
        """
        Opens the cv2.VideoCapture. Returns True if successful.
        """
        try:
            self.cap = cv2.VideoCapture(self.source)
            if not self.cap.isOpened():
                logger.error(f"Failed to open video source: {self.source}")
                return False
            logger.info(f"Successfully opened video source: {self.source}")
            return True
        except Exception as e:
            logger.error(f"Exception while opening video source {self.source}: {e}")
            return False

    def read_frame(self):
        """
        Reads one frame. 
        Returns (success: bool, frame: np.ndarray | None)
        """
        if not self.is_opened():
            return False, None
            
        success, frame = self.cap.read()
        if not success:
            # If it's a file, loop it!
            if isinstance(self.source, str) and not self.source.isdigit():
                logger.info(f"Looping video source: {self.source}")
                self.cap.set(cv2.CAP_PROP_POS_FRAMES, 0)
                success, frame = self.cap.read()
        return success, frame

    def release(self):
        """Releases the capture object."""
        if self.cap is not None:
            self.cap.release()
            self.cap = None
            logger.info("Video source released.")

    def is_opened(self) -> bool:
        """Returns whether capture is currently open."""
        return self.cap is not None and self.cap.isOpened()

    def get_fps(self) -> float:
        """Returns FPS of the video source."""
        if self.is_opened():
            return self.cap.get(cv2.CAP_PROP_FPS)
        return 0.0

    def __enter__(self):
        self.open()
        return self

    def __exit__(self, exc_type, exc_val, exc_tb):
        self.release()
