import { Request, Response, NextFunction } from 'express';
import { prisma } from '../db.js';

export async function verifyOperationalStatus(req: Request, res: Response, next: NextFunction) {
    const officeId = req.body.officeId || req.query.officeId as string;
    const targetDateStr = req.body.requestedDate || req.query.requestedDate as string;

    if (!officeId) {
        res.status(400).json({ error: 'Validation Error: officeId parameter is mandatory.' });
        return;
    }

    const trackingDate = targetDateStr ? new Date(targetDateStr) : new Date();
    const standardizedIsoDate = trackingDate.toISOString().split('T')[0]!;

    try {
        const targetOffice = await prisma.office.findUnique({
            where: { id: officeId },
            select: { state: true }
        });

        if (!targetOffice) {
            res.status(404).json({ error: 'Execution halted: The specified office registry profile was not found.' });
            return;
        }

        const holidayConflict = await prisma.stateHolidayCalendar.findFirst({
            where: {
                state: targetOffice.state as string,
                date: standardizedIsoDate,
            }
        });

        if (holidayConflict) {
            res.status(200).json({
                success: false,
                officeStatus: 'CLOSED',
                reason: `National/State public holiday restriction: ${holidayConflict.holidayName}.`,
                totalTimeCostMinutes: 0,
                estimatedWaitMinutes: 0
            });
            return;
        }

        next();
    } catch (error) {
        console.error('Holiday Checker Processing Interrupted:', error);
        next();
    }
}
