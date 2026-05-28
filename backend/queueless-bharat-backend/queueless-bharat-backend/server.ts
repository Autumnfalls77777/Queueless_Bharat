import 'dotenv/config';
import express from 'express';
import queueRouter from './routes/queue.routes.js';
import { startCctvMonitoringEngine } from './services/cctv.worker.js';

const app = express();
app.use(express.json());
app.use('/api/queue', queueRouter);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`🚀 Bharat Backend Server running flawlessly on http://localhost:${PORT}`);

    // Launch the background CCTV processor loop
    startCctvMonitoringEngine();
});
