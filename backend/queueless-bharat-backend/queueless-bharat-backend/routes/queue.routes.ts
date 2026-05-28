import { Router, Request, Response } from 'express';
import { bookQueueToken, getLiveQueueState } from '../controllers/queue.controller.js';
import { prisma } from '../db.js';
import { verifyOperationalStatus } from '../middlewares/holiday.middleware.js';
import { getCachedTravelTime } from '../services/maps.service.js';

const router = Router();

// POST /api/queue/book - Generates a new secure queue slot token
router.post('/book', bookQueueToken);

// GET /api/queue/live/:officeId - Fetches real-time line state for public displays
router.get('/live/:officeId', getLiveQueueState);

// GET /api/queue/analytics/cctv/:officeId
router.get('/analytics/cctv/:officeId', async (req: Request, res: Response) => {
    const officeId = req.params.officeId as string;

    try {
        const liveMetrics = await prisma.camera.findMany({
            where: { officeId },
            include: {
                analytics: {
                    orderBy: { recordedAt: 'desc' },
                    take: 1
                }
            }
        });

        res.status(200).json({ success: true, metrics: liveMetrics });
    } catch (error) {
        res.status(500).json({ error: 'Failed to extract real-time CCTV analysis metrics.' });
    }
});

// POST /api/queue/calculate-cost
router.post(
    '/calculate-cost',
    verifyOperationalStatus,
    async (req: Request, res: Response) => {
        const { officeId, serviceId, citizenLat, citizenLng, officeLat, officeLng } = req.body;

        try {
            const travelTimeMinutes = await getCachedTravelTime({
                originLat: citizenLat,
                originLng: citizenLng,
                destLat: officeLat,
                destLng: officeLng,
            });

            const activeTicketsAhead = await prisma.queueSnapshot.count({
                where: {
                    officeId,
                    serviceId,
                    status: 'ACTIVE',
                }
            });

            const expectedQueueWaitMinutes = activeTicketsAhead * 5;
            const totalTimeCost = travelTimeMinutes + expectedQueueWaitMinutes;

            res.status(200).json({
                success: true,
                officeStatus: 'OPEN',
                travelTimeMinutes,
                expectedQueueWaitMinutes,
                totalTimeCostMinutes: totalTimeCost,
            });

        } catch (error) {
            res.status(500).json({ error: 'Aggregation Engine execution timeout exception.' });
        }
    }
);

export default router;
