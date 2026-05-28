import logging
import pytz
from datetime import datetime

class ISTFormatter(logging.Formatter):
    """Custom formatter to output log times in IST (Asia/Kolkata)."""
    
    def converter(self, timestamp):
        dt = datetime.fromtimestamp(timestamp, pytz.utc)
        return dt.astimezone(pytz.timezone('Asia/Kolkata'))

    def formatTime(self, record, datefmt=None):
        dt = self.converter(record.created)
        if datefmt:
            s = dt.strftime(datefmt)
        else:
            try:
                s = dt.isoformat(timespec='milliseconds')
            except TypeError:
                s = dt.isoformat()
        return s

def get_logger(name: str) -> logging.Logger:
    """
    Returns a logger that outputs to console with format:
    [TIMESTAMP] [LEVEL] [MODULE_NAME] message
    Timestamp is in IST timezone.
    """
    logger = logging.getLogger(name)
    
    # Only configure if the logger has no handlers to avoid duplicate logs
    if not logger.handlers:
        logger.setLevel(logging.INFO)
        
        console_handler = logging.StreamHandler()
        console_handler.setLevel(logging.INFO)
        
        # Use our custom IST formatter
        formatter = ISTFormatter(
            fmt='[%(asctime)s] [%(levelname)s] [%(name)s] %(message)s',
            datefmt='%Y-%m-%d %H:%M:%S%z'
        )
        
        console_handler.setFormatter(formatter)
        logger.addHandler(console_handler)
        
        # Prevent log messages from being propagated to the root logger
        logger.propagate = False
        
    return logger
