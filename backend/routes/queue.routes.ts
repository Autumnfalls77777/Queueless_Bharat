import { Router } from 'express';
import { bookQueueToken, getLiveQueueState, getIncidents, updateIncidentStatus, getBroadcasts } from '../controllers/queue.controller.js';

const router = Router();

// POST /api/queue/book - Generates a new secure queue slot token
router.post('/book', bookQueueToken);

// GET /api/queue/live/:officeId - Fetches real-time line state for public displays
router.get('/live/:officeId', getLiveQueueState);

// GET /api/queue/incidents - Fetches active AI-detected incidents
router.get('/incidents', getIncidents);

// PATCH /api/queue/incidents/:id - Admin updates incident status
router.patch('/incidents/:id', updateIncidentStatus);

// GET /api/queue/broadcasts - Fetches active alerts/broadcasts
router.get('/broadcasts', getBroadcasts);

export default router;