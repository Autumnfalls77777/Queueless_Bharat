# QueueLess Bharat 🇮🇳

> **Hackathon Project** — A real-time, AI-powered queue management system for Indian government offices, banks, hospitals, and public service centres. Citizens can see live crowd levels detected via CCTV before they leave home, book virtual tokens, and get ML-powered "best time to visit" recommendations.

---

## Table of Contents

- [Architecture Overview](#architecture-overview)
- [Data Flow](#data-flow)
- [Project Structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Environment Setup](#environment-setup)
- [Running the Project](#running-the-project)
  - [1. Python ML Service (py\_ml)](#1-python-ml-service-py_ml)
  - [2. Python FastAPI Backend (backend/backend)](#2-python-fastapi-backend-backendbackend)
  - [3. Node.js Backend (backend/)](#3-nodejs-backend-backend)
  - [4. React Frontend](#4-react-frontend)
- [Integration Changes Made](#integration-changes-made)
- [API Reference](#api-reference)
- [Development Tips](#development-tips)

---

## Architecture Overview

```
┌─────────────────────────────────────────────────────────┐
│                    CCTV Camera Feed                     │
│           (RTSP / webcam / video file)                  │
└────────────────────┬────────────────────────────────────┘
                     │ raw frames
                     ▼
┌─────────────────────────────────────────────────────────┐
│          Python ML Service  (port 8001)                 │
│  YOLOv8 people detection → crowd count → snapshot JSON  │
│  FastAPI endpoints: /health  /queue/snapshot            │
│                     /queue/push-snapshot /queue/predict  │
└──────────┬──────────────────────────────┬───────────────┘
           │ writes JSON snapshots         │ REST (push-snapshot)
           │ to  py_ml/data/snapshots/    │
           ▼                              ▼
┌──────────────────────────┐   ┌──────────────────────────────┐
│  Python FastAPI Backend  │   │  Node.js Backend  (port 5001)│
│  (port 8000)             │   │  CCTV worker polls ML API    │
│  Auth / Offices / Queue  │   │  every 10 s for headcounts   │
│  WebSocket pub-sub       │   │  writes to Prisma DB         │
│  PostgreSQL + Redis      │   │                              │
└────────────┬─────────────┘   └──────────────┬───────────────┘
             │                                │
             └──────────────┬─────────────────┘
                            │  REST APIs
                            ▼
┌─────────────────────────────────────────────────────────┐
│              React + Vite Frontend  (port 5173)         │
│  - MapDashboard: shows offices with live crowd badges   │
│  - OfficeDetail: polls ML API every 15 s for live count │
│  - Analytics: displays ML crowd predictions in chart    │
│  - Token booking flow (OTP modal)                       │
└─────────────────────────────────────────────────────────┘
```

---

## Data Flow

```
CCTV → YOLOv8 (py_ml/main.py demo mode)
      → saves snapshot JSON to py_ml/data/snapshots/
      → pushes to POST /queue/push-snapshot (ML API)

ML API (/queue/snapshot)
      → reads latest snapshot JSON for an office_id
      → returns { people_in_queue, crowd_level, estimated_wait_minutes, ... }

Node backend CCTV worker (backend/services/cctv.worker.ts)
      → polls ML API /queue/snapshot every 10 s per online camera
      → writes CctvAnalytics + QueueSnapshot rows to PostgreSQL

Frontend (OfficeDetail.jsx)
      → calls mlService.getQueueSnapshot() → ML API directly every 15 s
      → displays live "X people detected" banner

Frontend (Analytics.jsx)
      → calls mlService.predictCrowd() → ML API /queue/predict
      → displays hourly crowd forecast chart with ML badge
```

---

## Project Structure

```
QueueLess-Bharat/
├── src/                        # React + Vite Frontend
│   ├── api/
│   │   ├── apiClient.js        # ← Updated: added mlApiClient for ML service
│   │   └── endpoints.js        # ← Updated: full ENDPOINTS + ML_ENDPOINTS
│   ├── config/
│   │   └── index.js            # ← Updated: added mlApiUrl, fixed useMockData
│   ├── services/
│   │   └── queueService.js     # ← Updated: added mlService (snapshot/predict/leave-time)
│   ├── pages/
│   │   ├── OfficeDetail.jsx    # ← Updated: polls ML API for live crowd count
│   │   └── Analytics.jsx       # ← Updated: fetches ML predictions for chart
│   └── data/
│       ├── mockOffices.js      # Mock office data (fallback)
│       └── mockAnalytics.js    # Mock analytics data (fallback)
│
├── backend/                    # Node.js Express Backend
│   ├── server.js               # ← Fixed: removed duplicate code, added CORS
│   ├── routes/
│   │   └── queue.routes.ts     # ← Fixed: was 3 files concatenated, now single file
│   ├── services/
│   │   └── cctv.worker.ts      # ← Updated: now calls Python ML API instead of random numbers
│   ├── controllers/
│   │   └── queue.controller.ts # Token booking + live queue state
│   └── package.json            # ← Updated: added express, cors as dependencies
│
├── backend/backend/            # Python FastAPI Backend
│   └── app/
│       ├── main.py             # FastAPI app factory with all routers
│       ├── modules/ml/router.py # /api/v1/internal/cv/ingest endpoint
│       ├── modules/queue/      # Queue snapshots, cost calculation
│       ├── modules/offices/    # Office CRUD
│       └── websockets.py       # WS pub-sub over Redis
│
├── py_ml/                      # Python ML Service (YOLOv8 + FastAPI)
│   ├── main.py                 # ← Updated: demo mode now pushes to ML API
│   ├── api/
│   │   ├── server.py           # FastAPI app (port 8001)
│   │   ├── routes.py           # ← Updated: added POST /queue/push-snapshot
│   │   └── schemas.py          # Pydantic models
│   ├── detection/
│   │   ├── people_detector.py  # YOLOv8 inference wrapper
│   │   ├── queue_counter.py    # ROI-based people counter with smoothing
│   │   └── video_source.py     # Video source abstraction (file/webcam/RTSP)
│   ├── analytics/              # Wait time, crowd level, prediction models
│   ├── config.py               # ML port (8001), thresholds, model paths
│   └── requirements.txt        # ultralytics, opencv, fastapi, httpx, lightgbm, ...
│
├── .env.example                # ← Updated: all env vars documented
└── README.md                   # This file
```

---

## Prerequisites

| Tool | Minimum Version | Notes |
|------|----------------|-------|
| Node.js | 18+ | For frontend & Node backend |
| Python | 3.10+ | For ML service & FastAPI backend |
| PostgreSQL | 14+ | Used by Python FastAPI backend |
| Redis | 6+ | Used by Python FastAPI backend (WebSocket pub-sub) |
| npm / pnpm | any | Package manager |
| pip | any | Python package manager |

> **For demo / development**: You can run **only** the ML service + frontend with `VITE_USE_MOCK_DATA=true`. The Python FastAPI backend and Node.js backend require PostgreSQL and Redis.

---

## Environment Setup

1. **Copy the example env file:**

```bash
cp .env.example .env.local
```

2. **Edit `.env.local`** and fill in:
   - `POSTGRES_PASSWORD` — your local PostgreSQL password
   - `GOOGLE_MAPS_API_KEY` — optional, for travel time calculation
   - Set `VITE_USE_MOCK_DATA=false` when you want to use real APIs

---

## Running the Project

### 1. Python ML Service (`py_ml/`)

This service runs YOLOv8 people detection and exposes crowd data via a FastAPI REST API on **port 8001**.

```bash
cd py_ml

# Install dependencies
pip install -r requirements.txt

# Option A — Run as REST API server (recommended for integration)
python main.py --mode api

# Option B — Run live demo with webcam (pushes counts to the API automatically)
python main.py --mode demo --source 0 --office-id OFC001 --camera-id CAM1 --office-type hospital

# Option C — Run with a video file
python main.py --mode demo --source data/sample_footage/sample_queue.mp4 --office-id OFC001 --camera-id CAM1
```

**Endpoints available at `http://localhost:8001`:**

| Method | Path | Description |
|--------|------|-------------|
| GET | `/health` | Health check |
| GET | `/queue/snapshot?office_id=X&office_type=Y` | Latest CCTV crowd count |
| POST | `/queue/push-snapshot` | Push count from YOLO detector |
| POST | `/queue/predict` | Hourly crowd predictions for a day |
| POST | `/user/leave-time` | When should citizen leave home |

---

### 2. Python FastAPI Backend (`backend/backend/`)

Full backend with authentication, offices, queue snapshots, and WebSocket real-time updates.

```bash
cd backend/backend

# Install dependencies
pip install -r requirements.txt

# Start infrastructure (PostgreSQL + Redis)
docker-compose up -d db redis   # from the backend/ directory

# Run database migrations
alembic upgrade head

# Start the API server
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

**Base URL:** `http://localhost:8000`  
**Swagger UI:** `http://localhost:8000/api/v1/openapi.json`

> **Docker alternative** — run everything at once:
> ```bash
> cd backend
> docker-compose up --build
> ```

---

### 3. Node.js Backend (`backend/`)

Lightweight Express server that polls the ML API every 10 seconds and writes crowd data to the database.

```bash
cd backend

# Install dependencies
npm install

# Development (auto-restart on file change)
npm run dev

# Production
npm start
```

**Base URL:** `http://localhost:5001`

> **Note:** The Node backend requires Prisma. Run `npx prisma generate` before starting if you get module errors.

---

### 4. React Frontend

```bash
# From project root

# Install dependencies (if not already done)
npm install

# Development server (mock data mode — works without any backend)
npm run dev

# Development server with real APIs
# (set VITE_USE_MOCK_DATA=false in .env.local first)
npm run dev

# Production build
npm run build
```

**Frontend URL:** `http://localhost:5173`

---

## Integration Changes Made

The three parts of the project (frontend, Node.js backend, Python ML) were built independently and had no real connections. The following changes were made to wire them together:

### `backend/server.js`
- **Fixed**: Removed duplicate code — the file had the same `import`/`listen` block pasted twice
- **Fixed**: Now properly starts the CCTV monitoring engine on server boot
- **Added**: CORS middleware so the React frontend on port 5173 can call it

### `backend/routes/queue.routes.ts`
- **Fixed**: Was three separate route files concatenated into one — causing parse errors. Restored to a single clean router with `bookQueueToken` and `getLiveQueueState`

### `backend/services/cctv.worker.ts`
- **Fixed**: Was using `Math.random()` as a placeholder instead of calling the ML service
- **Integrated**: Now calls `http://localhost:8001/queue/snapshot` every 10 seconds to get real YOLO-detected crowd counts. Falls back to DB-derived count if ML service is offline

### `backend/package.json`
- **Added**: `express` and `cors` as explicit dependencies (were missing), added `dev` and `start` scripts

### `py_ml/api/routes.py`
- **Added**: `POST /queue/push-snapshot` endpoint — the YOLO detector can push a fresh crowd count directly to the ML API, bypassing file-polling latency

### `py_ml/main.py`
- **Added**: `_push_to_ml_api()` helper that fires an HTTP POST to `/queue/push-snapshot` after each snapshot save in demo mode. This makes counts instantly available to the polling Node backend

### `src/config/index.js`
- **Added**: `mlApiUrl` (points to `http://localhost:8001` by default)
- **Fixed**: `useMockData` logic — previously only went live if `VITE_USE_MOCK_DATA === 'true'`; now goes live if it's NOT `'false'`, making it clearer to switch

### `src/api/endpoints.js`
- **Rewritten**: Corrected all endpoint paths to match the actual FastAPI router prefixes (`/api/v1/...`)
- **Added**: `ML_ENDPOINTS` export with all Python ML service routes

### `src/api/apiClient.js`
- **Added**: `mlApiClient` — a second fetch client pointing at `config.mlApiUrl` for ML service calls
- **Fixed**: Removed the guard that threw an error when called in mock mode

### `src/services/queueService.js`
- **Added**: `mlService` — a new service object exposing:
  - `getQueueSnapshot(officeId, officeType)` — live CCTV crowd count from ML API
  - `predictCrowd(officeId, officeType, date)` — hourly crowd predictions
  - `getLeaveTime({...})` — optimal departure time recommendation
  - All methods have mock fallbacks so the UI works offline

### `src/pages/OfficeDetail.jsx`
- **Integrated**: Now calls `mlService.getQueueSnapshot()` on load and polls every 15 seconds
- **Added**: `LiveCrowdBanner` component showing real-time people count, crowd level, and estimated wait time from CCTV
- **Integrated**: Chart now uses `mlService.predictCrowd()` when ML is available; falls back to mock data
- **Added**: Refresh button for the forecast chart

### `src/pages/Analytics.jsx`
- **Integrated**: "Today" tab now calls `mlService.predictCrowd()` and displays ML predictions in the area chart
- **Added**: "ML predictions active" indicator badge when real data is loaded

### `.env.example`
- **Rewritten**: Documented all environment variables for all three services

---

## API Reference

### ML Service (port 8001)

```http
GET /queue/snapshot?office_id=OFC001&office_type=hospital
```
```json
{
  "office_id": "OFC001",
  "snapshot_timestamp": "2026-05-27T13:00:00+05:30",
  "people_in_queue": 23,
  "estimated_wait_minutes": 34.5,
  "crowd_level": "moderate",
  "wait_time_confidence": "high",
  "source": "cctv"
}
```

```http
POST /queue/push-snapshot
Content-Type: application/json

{
  "office_id": "OFC001",
  "camera_id": "CAM1",
  "office_type": "hospital",
  "people_in_queue": 23,
  "confidence_score": 0.87
}
```

```http
POST /queue/predict
Content-Type: application/json

{
  "office_id": "OFC001",
  "office_type": "hospital",
  "prediction_date": "2026-05-27"
}
```

### FastAPI Backend (port 8000)

```http
GET  /api/v1/public/offices/                    # list all offices
GET  /api/v1/public/offices/{id}                # single office
GET  /api/v1/public/queues/live/{office_id}     # live queue snapshots
POST /api/v1/public/queues/calculate-cost       # travel + wait cost
POST /api/v1/internal/cv/ingest                 # ML → backend push (internal)
WS   /ws/queue/{office_id}                      # real-time WebSocket
```

---

## Development Tips

- **Mock mode (no backends needed):** Leave `VITE_USE_MOCK_DATA` unset or set to `true`. The frontend renders with realistic fake data.
- **Live ML only:** Start just `py_ml` and set `VITE_USE_MOCK_DATA=false`. OfficeDetail and Analytics will show real crowd data while everything else falls back to mocks.
- **Full stack:** Start all four services, set `VITE_USE_MOCK_DATA=false`.
- **YOLO needs a GPU or patience:** YOLOv8n (nano) runs on CPU but may be slow. Use `--source` with a short video file for testing instead of a live webcam.
- **WebSocket real-time updates** require Redis to be running. Otherwise the FastAPI backend will fail to start.
