import asyncio
from app.db.session import AsyncSessionLocal
from sqlalchemy import text

async def main():
    async with AsyncSessionLocal() as db:
        res = await db.execute(text("SELECT table_name FROM information_schema.tables WHERE table_schema='public'"))
        print("Tables in Database:")
        for row in res.all():
            print(f"- {row[0]}")
        
        # Check columns of offices
        res_cols = await db.execute(text("SELECT column_name, data_type FROM information_schema.columns WHERE table_name='offices'"))
        print("\nColumns in 'offices' table:")
        for row in res_cols.all():
            print(f"  {row[0]}: {row[1]}")
            
        # Check columns of cameras
        res_cols = await db.execute(text("SELECT column_name, data_type FROM information_schema.columns WHERE table_name='cameras'"))
        print("\nColumns in 'cameras' table:")
        for row in res_cols.all():
            print(f"  {row[0]}: {row[1]}")

if __name__ == '__main__':
    asyncio.run(main())
