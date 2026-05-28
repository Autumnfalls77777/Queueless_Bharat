from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from typing import Dict
from app.core.redis import get_redis

router = APIRouter()

class ConnectionManager:
    def __init__(self):
        self.active_connections: Dict[str, list[WebSocket]] = {}

    async def connect(self, websocket: WebSocket, office_id: str):
        await websocket.accept()
        if office_id not in self.active_connections:
            self.active_connections[office_id] = []
        self.active_connections[office_id].append(websocket)

    def disconnect(self, websocket: WebSocket, office_id: str):
        if office_id in self.active_connections:
            self.active_connections[office_id].remove(websocket)

    async def broadcast(self, message: str, office_id: str):
        if office_id in self.active_connections:
            for connection in self.active_connections[office_id]:
                await connection.send_text(message)

manager = ConnectionManager()

@router.websocket("/ws/queue/{office_id}")
async def websocket_endpoint(websocket: WebSocket, office_id: str):
    await manager.connect(websocket, office_id)
    redis_conn = await get_redis()
    pubsub = redis_conn.pubsub()
    
    try:
        # Subscribe to Redis channel for this office
        await pubsub.subscribe(f"office:{office_id}")
        
        async for message in pubsub.listen():
            if message['type'] == 'message':
                await websocket.send_text(message['data'])
    except WebSocketDisconnect:
        manager.disconnect(websocket, office_id)
    finally:
        await pubsub.unsubscribe(f"office:{office_id}")
