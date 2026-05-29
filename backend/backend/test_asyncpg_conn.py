import asyncio
import asyncpg

async def test():
    print("Attempting asyncpg connection...", flush=True)
    try:
        conn = await asyncio.wait_for(
            asyncpg.connect(
                host='localhost',
                port=5432,
                user='postgres',
                password='autumnshade@12345',
                database='queless_bharat'
            ),
            timeout=10
        )
        print("Connected OK!", flush=True)
        await conn.close()
    except asyncio.TimeoutError:
        print("TIMEOUT after 10s", flush=True)
    except Exception as e:
        print(f"ERROR: {type(e).__name__}: {e}", flush=True)

print("Starting test...", flush=True)
asyncio.run(test())
print("Done.", flush=True)
