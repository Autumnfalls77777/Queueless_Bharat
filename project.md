# Queueless Bharat - Project Documentation

## Features
- **Real-Time Queue Management:** A real-time, AI-powered system designed for Indian government offices, banks, hospitals, and public service centres.
- **Live Crowd Detection:** Citizens can view live crowd levels detected via CCTV before leaving their homes.
- **Virtual Tokens:** Users can book virtual tokens for an office before arriving (includes an OTP modal flow).
- **ML-Powered Recommendations:** "Best time to visit" recommendations using machine learning models based on historical and live data.
- **Map Dashboard:** An interactive map showing offices with live crowd badges.
- **Analytics:** Hourly crowd forecast charts leveraging ML predictions.

## Tech Stack
- **Frontend:** React + Vite
- **Node.js Backend:** Node.js with Express and Prisma ORM
- **Python FastAPI Backend:** FastAPI for authentication and core APIs
- **Python ML Service:** YOLOv8 (Ultralytics) for people detection, LightGBM for prediction, and OpenCV for video processing
- **Databases:** PostgreSQL (Main Data) and Redis (WebSocket Pub-Sub)

## Directory Design
- `src/`: Contains the React + Vite frontend application (pages, UI components, API clients, and services).
- `backend/`: The Node.js Express backend. It includes the CCTV worker that polls the ML API and records crowd data to the PostgreSQL database.
- `backend/backend/`: The Python FastAPI backend. It manages authentication, offices, core queue logic, and WebSocket real-time updates.
- `py_ml/`: The Python ML Service. Contains the YOLOv8 object detection logic, analytics models, and a dedicated FastAPI server for ML-related endpoints.

## Communication (How Frontend, Node.js Backend, and Python Connect)
1. **CCTV to ML Service (`py_ml`):** The CCTV feed is processed by YOLOv8. It generates crowd counts, saves snapshot JSONs locally, and instantly pushes them to the ML API via `POST /queue/push-snapshot`.
2. **Node Backend to ML Service:** The Node.js backend runs a CCTV worker (`services/cctv.worker.ts`) that polls the ML API (`/queue/snapshot`) every 10 seconds for online cameras, and writes the `CctvAnalytics` and `QueueSnapshot` rows into the database.
3. **Frontend to ML Service:** The React frontend directly fetches live data from the ML API. For example, `OfficeDetail.jsx` polls the ML API every 15 seconds to display a live "people detected" banner, and `Analytics.jsx` calls `/queue/predict` for charts.
4. **FastAPI & Node Backend:** The system utilizes PostgreSQL as the single source of truth that both the FastAPI application and the Node.js backend can interact with. FastAPI handles WebSocket pub-sub over Redis to provide real-time updates to connected clients.

## Data Storage
- **Relational Data:** The primary data (e.g., offices, token bookings, queue snapshots, CCTV analytics) is stored in **PostgreSQL**.
- **Real-Time/Ephemeral Data:** Real-time event broadcasting (WebSockets) relies on **Redis**.
- **Raw Snapshots:** The Python ML service initially writes JSON snapshots to the local filesystem at `py_ml/data/snapshots/`.

## Database Location & Access
- **Where is it?** The PostgreSQL and Redis databases run inside Docker containers orchestrated from the FastAPI backend directory.
- **How to Access:**
  1. The databases are launched via Docker Compose. Navigate to `backend/backend/` and run:
     ```bash
     docker-compose up -d db redis
     ```
  2. The connection credentials (like `POSTGRES_PASSWORD`) are configured in the `.env.local` file located in the root directory.
  3. Once running, you can connect to PostgreSQL on its default exposed port (typically `5432` on `localhost`) using any database client (such as pgAdmin, DBeaver, or `psql`).
  4. In the codebase, the Node.js backend interacts with the database using **Prisma** (schema definition and queries), while the FastAPI backend uses **SQLAlchemy** (and Alembic for migrations).
