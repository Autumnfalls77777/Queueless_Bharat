import asyncio
import asyncpg

async def test():
    try:
        conn = await asyncio.wait_for(
            asyncpg.connect(
                host='localhost',
                port=5432,
                user='postgres',
                password='autumnshade@12345',
                database='queless_bharat'
            ),
            timeout=5
        )
        print("Connected successfully!")
        await conn.close()
    except asyncio.TimeoutError:
        print("ERROR: Connection timed out")
    except Exception as e:
        print(f"ERROR: {type(e).__name__}: {e}")

asyncio.run(test())
