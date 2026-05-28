import asyncio
from sqlalchemy import text
from app.db.session import AsyncSessionLocal
from sqlalchemy.exc import SQLAlchemyError

async def check_db():
    print("--- Database Connectivity Check ---")
    try:
        async with AsyncSessionLocal() as db:
            result = await db.execute(text("SELECT 1"))
            print("✅ Database connection successful!")
            # Also check for a table
            result = await db.execute(text("SELECT count(*) FROM users"))
            print(f"✅ Users table found. Count: {result.scalar()}")
    except SQLAlchemyError as e:
        print(f"❌ Database error: {e}")
    except Exception as e:
        print(f"❌ General error: {e}")

if __name__ == "__main__":
    asyncio.run(check_db())
