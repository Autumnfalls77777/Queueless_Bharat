import asyncio
import uuid
from app.db.session import AsyncSessionLocal
from app.modules.offices.models import Office, Service
from app.modules.queue.models import Camera, CameraStatusEnum, QueueSnapshot, QueueSourceEnum, CrowdPrediction, PredictionLevelEnum
from datetime import datetime, timedelta

async def seed_data():
    print("Initializing complete database seed for 6 real offices...")
    async with AsyncSessionLocal() as db:
        # Clear existing data to ensure clean state
        # (Be careful with cascade delete - since models have relationships, order matters)
        from sqlalchemy import text
        await db.execute(text("TRUNCATE TABLE cctv_analytics CASCADE"))
        await db.execute(text("TRUNCATE TABLE queue_snapshots CASCADE"))
        await db.execute(text("TRUNCATE TABLE crowd_predictions CASCADE"))
        await db.execute(text("TRUNCATE TABLE cameras CASCADE"))
        await db.execute(text("TRUNCATE TABLE services CASCADE"))
        await db.execute(text("TRUNCATE TABLE offices CASCADE"))
        await db.commit()

        # Define 6 offices
        office_data = [
            {
                "id": "a4d3a4d3-0001-4000-a000-000000000001",
                "name": "Aadhaar Seva Kendra",
                "type": "aadhaar",
                "address": "Connaught Place, Block A, New Delhi - 110001",
                "latitude": 28.6315,
                "longitude": 77.2167,
                "state": "Delhi",
                "district": "New Delhi",
                "services": [
                    {"name": "New Aadhaar", "avg_time": 15},
                    {"name": "Update Address", "avg_time": 10},
                    {"name": "Biometric Update", "avg_time": 12},
                    {"name": "Name Change", "avg_time": 10},
                    {"name": "Mobile Link", "avg_time": 5}
                ]
            },
            {
                "id": "b5e4b5e4-0002-4000-a000-000000000002",
                "name": "Regional Transport Office",
                "type": "rto",
                "address": "Tardeo, Mumbai - 400034",
                "latitude": 18.9731,
                "longitude": 72.8103,
                "state": "Maharashtra",
                "district": "Mumbai",
                "services": [
                    {"name": "Driving License", "avg_time": 20},
                    {"name": "RC Transfer", "avg_time": 15},
                    {"name": "Fitness Certificate", "avg_time": 25},
                    {"name": "Permit Renewal", "avg_time": 10},
                    {"name": "Learner's License", "avg_time": 12}
                ]
            },
            {
                "id": "c6f5c6f5-0003-4000-a000-000000000003",
                "name": "SBI Main Branch",
                "type": "bank",
                "address": "M.G. Road, Bengaluru - 560001",
                "latitude": 12.9754,
                "longitude": 77.6065,
                "state": "Karnataka",
                "district": "Bengaluru",
                "services": [
                    {"name": "Account Opening", "avg_time": 15},
                    {"name": "Loan Application", "avg_time": 30},
                    {"name": "Locker Services", "avg_time": 10},
                    {"name": "FD/RD", "avg_time": 8},
                    {"name": "Passbook Update", "avg_time": 4}
                ]
            },
            {
                "id": "d7a6d7a6-0004-4000-a000-000000000004",
                "name": "Pune Railway Booking Counter",
                "type": "railway",
                "address": "Pune Junction, Pune - 411001",
                "latitude": 18.5286,
                "longitude": 73.8741,
                "state": "Maharashtra",
                "district": "Pune",
                "services": [
                    {"name": "Ticket Booking", "avg_time": 8},
                    {"name": "Cancellation", "avg_time": 6},
                    {"name": "Tatkal Booking", "avg_time": 12},
                    {"name": "Senior Citizen Quota", "avg_time": 10},
                    {"name": "Platform Ticket", "avg_time": 2}
                ]
            },
            {
                "id": "e8b7e8b7-0005-4000-a000-000000000005",
                "name": "AIIMS OPD Registration",
                "type": "hospital",
                "address": "Ansari Nagar, New Delhi - 110029",
                "latitude": 28.5665,
                "longitude": 77.2100,
                "state": "Delhi",
                "district": "New Delhi",
                "services": [
                    {"name": "OPD Registration", "avg_time": 10},
                    {"name": "Lab Reports", "avg_time": 8},
                    {"name": "Appointment Booking", "avg_time": 12},
                    {"name": "Emergency", "avg_time": 5},
                    {"name": "Pharmacy", "avg_time": 15}
                ]
            },
            {
                "id": "f9c8f9c8-0006-4000-a000-000000000006",
                "name": "Passport Seva Kendra",
                "type": "government",
                "address": "Anna Salai, Chennai - 600002",
                "latitude": 13.0628,
                "longitude": 80.2500,
                "state": "Tamil Nadu",
                "district": "Chennai",
                "services": [
                    {"name": "New Passport", "avg_time": 25},
                    {"name": "Renewal", "avg_time": 15},
                    {"name": "Tatkal Passport", "avg_time": 20},
                    {"name": "PCC", "avg_time": 10},
                    {"name": "EC Booklet", "avg_time": 12}
                ]
            }
        ]

        for item in office_data:
            office_id = uuid.UUID(item["id"])
            office = Office(
                id=office_id,
                name=item["name"],
                type=item["type"],
                address=item["address"],
                latitude=item["latitude"],
                longitude=item["longitude"],
                state=item["state"],
                district=item["district"]
            )
            db.add(office)
            print(f"Adding Office: {office.name}")

            # Add services and attach cameras/snapshots
            for svc_item in item["services"]:
                svc_id = uuid.uuid4()
                service = Service(
                    id=svc_id,
                    office_id=office_id,
                    name=svc_item["name"],
                    avg_time=svc_item["avg_time"]
                )
                db.add(service)

                # Add a simulated camera for this service
                camera = Camera(
                    id=uuid.uuid4(),
                    office_id=office_id,
                    service_id=svc_id,
                    rtsp_url=f"rtsp://admin:pass123@192.168.1.{100 + svc_item['avg_time']}:554/stream1",
                    status=CameraStatusEnum.ONLINE
                )
                db.add(camera)

                # Add a queue snapshot representing current crowd
                # (Set a headcount based on the office type)
                people_count = 10
                if item["type"] == "hospital":
                    people_count = 45
                elif item["type"] == "rto":
                    people_count = 32
                elif item["type"] == "aadhaar":
                    people_count = 8
                
                snapshot = QueueSnapshot(
                    id=uuid.uuid4(),
                    office_id=office_id,
                    service_id=svc_id,
                    timestamp=datetime.utcnow(),
                    people_count=people_count,
                    estimated_wait_min=people_count * svc_item["avg_time"],
                    source=QueueSourceEnum.CV,
                    confidence_score=0.88,
                    status="ACTIVE"
                )
                db.add(snapshot)

            # Add hourly predictions for next 24 hours
            now = datetime.utcnow()
            for hour in range(8, 19): # 8 AM to 6 PM
                pred = CrowdPrediction(
                    id=uuid.uuid4(),
                    office_id=office_id,
                    date=now.replace(hour=hour, minute=0, second=0, microsecond=0),
                    hour_slot=hour,
                    predicted_level=PredictionLevelEnum.MODERATE if hour in (11, 12, 13, 14) else PredictionLevelEnum.LOW,
                    confidence_score=0.91,
                    estimated_wait=15
                )
                db.add(pred)

        await db.commit()
        print("Database seeded successfully with 6 real offices, services, cameras, and snapshots!")

if __name__ == "__main__":
    asyncio.run(seed_data())
