import sys
import os

sys.path.append(os.path.dirname(os.path.abspath(__file__)))

print("Importing py_ml config...", flush=True)
import config
print("Importing api.routes...", flush=True)
from api.routes import router
print("Import successful!", flush=True)
