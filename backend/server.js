import './load-env.js';
import express from 'express';
import cors from 'cors';
import queueRouter from './routes/queue.routes.js';
import ticketsRouter from './routes/tickets.routes.js';
import { startCctvMonitoringEngine } from './services/cctv.worker.js';

const app = express();

app.use(cors({
  origin: [
    process.env.FRONTEND_URL || 'http://localhost:5173',
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'http://localhost:4173',
    'http://127.0.0.1:4173'
  ],
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  credentials: true,
}));

// Global parsing middleware required to process JSON payloads from client requests
app.use(express.json());

// Health check
app.get('/health', (_req, res) => res.json({ status: 'ok', service: 'queueless-bharat-node' }));

// Mount the queue management routes to the api namespace
app.use('/api/queue', queueRouter);
app.use('/api/tickets', ticketsRouter);

const PORT = process.env.PORT || 5001;
app.listen(PORT, () => {
  console.log(`🚀 Bharat Node Backend running on http://localhost:${PORT}`);

  // Launch the background CCTV processor loop that polls the Python ML API
  startCctvMonitoringEngine();
});
