import asyncio
from arq import create_pool
from arq.connections import RedisSettings
import os

# To match standard config from settings
REDIS_URL = os.getenv("REDIS_URL", "redis://redis:6379/0")

async def notification_worker(ctx, user_id: str, message: str):
    """
    Stub for Firebase Cloud messaging
    """
    print(f"Sending push notification to user {user_id}: {message}")
    await asyncio.sleep(1) # mock delay
    print("Notification sent successfully")

async def startup(ctx):
    print("Starting worker background tasks...")

async def shutdown(ctx):
    print("Worker shutting down...")

class WorkerSettings:
    functions = [notification_worker]
    on_startup = startup
    on_shutdown = shutdown
    
    # Customise redis connection string parsing if needed
    # using default localhost:6379 for hackathon tests, easily injected
    redis_settings = RedisSettings() 
