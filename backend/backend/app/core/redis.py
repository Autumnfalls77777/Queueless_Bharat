import redis.asyncio as redis
from app.core.config import settings

# Global Redis Pool
redis_pool = None

async def init_redis():
    global redis_pool
    redis_pool = redis.from_url(settings.REDIS_URL, encoding="utf-8", decode_responses=True)
    return redis_pool

async def get_redis():
    if not redis_pool:
        await init_redis()
    return redis_pool

async def close_redis():
    if redis_pool:
        await redis_pool.close()
