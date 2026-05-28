import argparse
import sys
import os
import cv2

# Ensure the root directory is on the python path
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from detection.roi_manager import select_roi
from detection.video_source import VideoSource
import config

def main():
    parser = argparse.ArgumentParser(description="Select Region of Interest (ROI) for an office.")
    parser.add_argument("--source", type=str, default=config.VIDEO_SOURCE_FILE,
                        help="Video source (file path, RTSP url, or 0 for webcam)")
    parser.add_argument("--office-id", type=str, default="OFC001",
                        help="Office ID to save the ROI under")
    
    args = parser.parse_args()
    
    source = args.source
    if source.isdigit():
        source = int(source)
        
    print(f"Opening video source: {source}")
    with VideoSource(source) as vs:
        if not vs.is_opened():
            print(f"Error: Could not open video source {source}")
            return
            
        success, frame = vs.read_frame()
        if not success:
            print("Error: Could not read frame from video source.")
            return
            
        print(f"Starting ROI selection for office {args.office_id}")
        select_roi(frame, args.office_id)
        print("ROI selection completed.")

if __name__ == "__main__":
    main()
