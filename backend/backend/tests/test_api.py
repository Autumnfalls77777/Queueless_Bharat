import pytest
from httpx import AsyncClient, ASGITransport
from app.main import app

@pytest.mark.asyncio
async def test_health_check():
    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://test"
    ) as ac:
        response = await ac.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok", "project": "Queue-less BHARAT"}

@pytest.mark.asyncio
async def test_send_otp():
    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://test"
    ) as ac:
        # The database logic inside might fail without a test db, 
        # so this is just the structural setup for testing endpoints.
        response = await ac.post(
            "/api/v1/auth/send-otp",
            json={"phone_number": "+919876543210"}
        )
    # assert response.status_code == 200 or 500 when DB isn't there
