import asyncio
from sqlalchemy import text
from app.db.session import AsyncSessionLocal

async def drop_legacy_tables():
    print("--- Dropping Legacy Prisma Tables ---")
    legacy_tables = [
        "\"Service\"", "\"QueueSnapshot\"", "\"CctvAnalytics\"", 
        "\"Camera\"", "\"Office\"", "\"CrowdPrediction\"", 
        "\"StateHolidayCalendar\"", "\"_prisma_migrations\""
    ]
    
    async with AsyncSessionLocal() as db:
        for table in legacy_tables:
            try:
                # Use CASCADE to handle dependencies
                await db.execute(text(f"DROP TABLE IF EXISTS {table} CASCADE"))
                print(f"✅ Dropped table {table}")
            except Exception as e:
                print(f"⚠️ Could not drop {table}: {e}")
        await db.commit()
    print("--- Cleanup Complete ---")

if __name__ == "__main__":
    asyncio.run(drop_legacy_tables())
