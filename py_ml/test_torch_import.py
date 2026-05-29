import time
import sys

print("Testing imports...", flush=True)

t0 = time.time()
print("Importing torch...", end="", flush=True)
try:
    import torch
    print(f" done in {time.time() - t0:.2f}s", flush=True)
except Exception as e:
    print(f" failed: {e}", flush=True)

t1 = time.time()
print("Importing ultralytics...", end="", flush=True)
try:
    from ultralytics import YOLO
    print(f" done in {time.time() - t1:.2f}s", flush=True)
except Exception as e:
    print(f" failed: {e}", flush=True)

print(f"Total time: {time.time() - t0:.2f}s", flush=True)
