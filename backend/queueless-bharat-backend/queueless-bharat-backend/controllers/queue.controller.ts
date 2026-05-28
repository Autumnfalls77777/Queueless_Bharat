import { Request, Response } from 'express';
import { prisma } from '../db.js';
import { anonymizeIdentity } from '../utils/crypto.utils.js';

export async function bookQueueToken(req: Request, res: Response) {
    const { rawIdentityString, serviceId, officeId } = req.body;

    if (!rawIdentityString || !serviceId || !officeId) {
        res.status(400).json({
            error: 'Missing required parameters. Ensure rawIdentityString, serviceId, and officeId are provided.'
        });
        return;
    }

    try {
        const identityTokenPlaceholder = anonymizeIdentity(rawIdentityString);

        const existingBooking = await prisma.queueSnapshot.findFirst({
            where: {
                identityHash: identityTokenPlaceholder,
                status: 'ACTIVE',
            },
        });

        if (existingBooking) {
            res.status(400).json({
                error: 'Policy Restriction: You already hold an active ticket booking in the system.'
            });
            return;
        }

        const activeTicketsCount = await prisma.queueSnapshot.count({
            where: {
                officeId,
                serviceId,
                status: 'ACTIVE'
            }
        });
        const nextQueueNumber = activeTicketsCount + 1;

        const newTicket = await prisma.queueSnapshot.create({
            data: {
                identityHash: identityTokenPlaceholder,
                serviceId,
                officeId,
                queueNumber: nextQueueNumber,
                status: 'ACTIVE',
            },
        });

        res.status(201).json({
            success: true,
            ticketId: newTicket.id,
            queueNumber: newTicket.queueNumber,
            estimatedWaitMinutes: activeTicketsCount * 5
        });

    } catch (error) {
        console.error('Queue Engine Transaction Failure:', error);
        res.status(500).json({ error: 'Internal system transaction failure. Please try again.' });
    }
}

export async function getLiveQueueState(req: Request, res: Response) {
    const officeId = req.params.officeId as string;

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

        res.status(200).json({ officeId, totalActive: activeQueues.length, queue: activeQueues });
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch live queue parameters.' });
    }
}
