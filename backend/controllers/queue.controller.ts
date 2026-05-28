import { Request, Response } from 'express';
import { prisma } from '../db.js'; // Adjust path based on your Prisma instance export
import { anonymizeIdentity } from '../utils/crypto.utils.js';

export async function bookQueueToken(req: Request, res: Response) {
  const { rawIdentityString, serviceId, officeId } = req.body;

  // Validate incoming request body attributes
  if (!rawIdentityString || !serviceId || !officeId) {
    return res.status(400).json({ 
      error: 'Missing required parameters. Ensure rawIdentityString, serviceId, and officeId are provided.' 
    });
  }

  try {
    // Convert plain text identification immediately into an anonymous 64-character hash signature
    const identityTokenPlaceholder = anonymizeIdentity(rawIdentityString);

    // 1. Compliance Check: Ensure this identity key doesn't already hold an ACTIVE ticket
    const existingBooking = await prisma.queueSnapshot.findFirst({
      where: {
        identityHash: identityTokenPlaceholder,
        status: 'ACTIVE',
      },
    });

    if (existingBooking) {
      return res.status(400).json({ 
        error: 'Policy Restriction: You already hold an active ticket booking in the system.' 
      });
    }

    // 2. Sequential Token Generation: Count active tickets ahead to assign the next number
    const activeTicketsCount = await prisma.queueSnapshot.count({
      where: {
        officeId,
        serviceId,
        status: 'ACTIVE'
      }
    });
    const nextQueueNumber = activeTicketsCount + 1;

    // 3. Database Transaction: Atomic creation of the system ticket record
    const newTicket = await prisma.queueSnapshot.create({
      data: {
        identityHash: identityTokenPlaceholder,
        serviceId,
        officeId,
        queueNumber: nextQueueNumber,
        status: 'ACTIVE',
      },
    });

    return res.status(201).json({ 
      success: true, 
      ticketId: newTicket.id,
      queueNumber: newTicket.queueNumber,
      estimatedWaitMinutes: activeTicketsCount * 5 // Rough estimate placeholder (5 mins per person ahead)
    });

  } catch (error) {
    console.error('Queue Engine Transaction Failure:', error);
    return res.status(500).json({ error: 'Internal system transaction failure. Please try again.' });
  }
}

/**
 * Fetches the live structural state of a queue for dashboard tracking
 */
export async function getLiveQueueState(req: Request, res: Response) {
  const { officeId } = req.params;

  try {
    const activeQueues = await prisma.queueSnapshot.findMany({
      where: { officeId, status: 'ACTIVE' },
      orderBy: { queueNumber: 'asc' },
      select: {
        id: true,
        queueNumber: true,
        serviceId: true,
        createdAt: true
      }
    });

    return res.status(200).json({ officeId, totalActive: activeQueues.length, queue: activeQueues });
  } catch (error) {
    return res.status(500).json({ error: 'Failed to fetch live queue parameters.' });
  }
}

export async function getIncidents(req: Request, res: Response) {
  try {
    const incidents = await prisma.incident.findMany({
      orderBy: { createdAt: 'desc' },
      include: { office: true },
      take: 20
    });
    // Format to match frontend expectations
    const formatted = incidents.map(inc => ({
      id: inc.id,
      category: inc.type,
      description: inc.description,
      severity: inc.severity.toLowerCase(),
      status: inc.status.toLowerCase(),
      location: inc.office.name,
      confidence: inc.confidenceScore ? Math.round(inc.confidenceScore * 100) : 95,
      created_at: inc.createdAt.toISOString()
    }));
    return res.status(200).json(formatted);
  } catch (error) {
    return res.status(500).json({ error: 'Failed to fetch incidents.' });
  }
}

export async function updateIncidentStatus(req: Request, res: Response) {
  const { id } = req.params;
  const { status } = req.body;
  try {
    await prisma.incident.update({
      where: { id },
      data: { status: status.toUpperCase() }
    });
    return res.status(200).json({ success: true });
  } catch (error) {
    return res.status(500).json({ error: 'Failed to update incident.' });
  }
}

export async function getBroadcasts(req: Request, res: Response) {
  try {
    const alerts = await prisma.alert.findMany({
      where: { active: true },
      orderBy: { createdAt: 'desc' },
      include: { incident: { include: { office: true } } }
    });
    const formatted = alerts.map(a => ({
      id: a.id,
      title: a.title,
      message: a.message,
      region: a.incident?.office?.state || 'Unknown',
      hazard_type: a.incident?.type.toLowerCase() || 'emergency',
      priority: a.priority.toLowerCase(),
      active: a.active,
      created_at: a.createdAt.toISOString()
    }));
    return res.status(200).json(formatted);
  } catch (error) {
    return res.status(500).json({ error: 'Failed to fetch broadcasts.' });
  }
}