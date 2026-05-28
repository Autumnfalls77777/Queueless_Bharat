import asyncio
from app.db.session import AsyncSessionLocal
from app.modules.offices.models import Office, Service

async def seed_data():
    async with AsyncSessionLocal() as db:
        # Mocking seed logic
        office = Office(
            name="Delhi RTO Headquarters",
            type="RTO",
            address="Underhill Road, Civil Lines",
            latitude=28.6758,
            longitude=77.2251,
            state="Delhi",
            district="Central"
        )
        db.add(office)
        await db.flush()

        service = Service(
            office_id=office.id,
            name="Driving License Renewal",
            avg_time=7 # 7 minutes processing time
        )
        db.add(service)
        
        await db.commit()
        print("Data seeded successfully!")

if __name__ == "__main__":
    asyncio.run(seed_data())
