import { Request, Response, NextFunction } from 'express';
import { prisma } from '../db.js';

/**
 * Express middleware that intersects incoming queue lookups with stored 
 * calendar matrices to enforce regional structural shutdown flags instantly.
 */
export async function verifyOperationalStatus(req: Request, res: Response, next: NextFunction) {
  const officeId = req.body.officeId || req.query.officeId as string;
  const targetDateStr = req.body.requestedDate || req.query.requestedDate as string;

  if (!officeId) {
    return res.status(400).json({ error: 'Validation Error: officeId parameter is mandatory.' });
  }

  // Parse the query target date or fall back precisely to the current server runtime moment
  const trackingDate = targetDateStr ? new Date(targetDateStr) : new Date();
  const standardizedIsoDate = trackingDate.toISOString().split('T')[0]; // Format: YYYY-MM-DD

  try {
    // 1. Fetch the target office parameters to isolate its regional state territory
    const targetOffice = await prisma.office.findUnique({
      where: { id: officeId },
      select: { stateLocation: true } // e.g., "Delhi", "Maharashtra"
    });

    if (!targetOffice) {
      return res.status(404).json({ error: 'Execution halted: The specified office registry profile was not found.' });
    }

    // 2. Query our internal public calendar state tables to verify holiday conflicts
    const holidayConflict = await prisma.stateHolidayCalendar.findFirst({
      where: {
        state: targetOffice.stateLocation,
        date: standardizedIsoDate,
      }
    });

    if (holidayConflict) {
      // Short-Circuit evaluation sequence immediately with high clarity feedback metrics
      return res.status(200).json({
        success: false,
        officeStatus: 'CLOSED',
        reason: `National/State public holiday restriction: ${holidayConflict.holidayName}.`,
        totalTimeCostMinutes: 0,
        estimatedWaitMinutes: 0
      });
    }

    // No holiday boundaries triggered. Hand off context gracefully to downstream model handlers
    return next();
  } catch (error) {
    console.error('Holiday Checker Processing Interrupted:', error);
    return next(); // Fail-open resilience strategy: Keep critical logistics pathways accessible on system hitches
  }
}