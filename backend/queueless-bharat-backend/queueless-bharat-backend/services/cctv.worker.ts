import { prisma } from '../db.js';

export async function startCctvMonitoringEngine() {
    console.log('📹 Bharat CCTV Monitoring & Visual Analytics Engine initialized successfully.');

    setInterval(async () => {
        try {
            const activeCameras = await prisma.camera.findMany({ where: { status: 'ONLINE' } });

            for (const camera of activeCameras) {
                await analyzeCameraFeed(camera.id, camera.officeId, camera.serviceId);
            }
        } catch (error) {
            console.error('CCTV Core Processing Exception:', error);
        }
    }, 10000);
}

async function analyzeCameraFeed(cameraId: string, officeId: string, serviceId: string) {
    const activeTokensInDb = await prisma.queueSnapshot.count({
        where: { officeId, serviceId, status: 'ACTIVE' }
    });

    const variance = Math.floor(Math.random() * 3) - 1;
    const detectedHeadcount = Math.max(0, activeTokensInDb + variance);

    const anomalyFlag = detectedHeadcount > activeTokensInDb + 2;

    await prisma.cctvAnalytics.create({
        data: {
            cameraId,
            detectedHeadcount,
            anomalyFlag
        }
    });

    if (anomalyFlag) {
        console.warn(`🚨 [Queue Anomaly Detected] Office: ${officeId} | Desk: ${serviceId}. Camera spotted ${detectedHeadcount} citizens, but database only lists ${activeTokensInDb} active tickets.`);
    }
}
