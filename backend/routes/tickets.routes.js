import express from 'express';
import { prisma } from '../db.ts';
import { rateLimit } from 'express-rate-limit';

const router = express.Router();

// Rate limiter: Max 3 tickets per IP per 15 minutes
const ticketLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 3,
  message: { error: 'Too many tickets submitted from this IP, please try again after 15 minutes.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// POST /api/tickets - Submit a new support ticket
router.post('/', ticketLimiter, async (req, res) => {
  try {
    const { name, email, phone, age, subject, message } = req.body;
    
    if (!name || !email || !message) {
      return res.status(400).json({ error: 'Name, email, and message are required fields.' });
    }

    const ticket = await prisma.ticket.create({
      data: {
        name,
        email,
        phone: phone || null,
        age: age ? parseInt(age, 10) : null,
        subject: subject || null,
        message,
      },
    });

    res.status(201).json({ message: 'Ticket submitted successfully', ticket });
  } catch (error) {
    console.error('Error submitting ticket:', error);
    res.status(500).json({ error: 'Internal server error while submitting ticket.' });
  }
});

// GET /api/tickets - Fetch all tickets (for admin dashboard)
router.get('/', async (req, res) => {
  try {
    const tickets = await prisma.ticket.findMany({
      orderBy: { createdAt: 'desc' },
    });
    res.json(tickets);
  } catch (error) {
    console.error('Error fetching tickets:', error);
    res.status(500).json({ error: 'Internal server error while fetching tickets.' });
  }
});

// GET /api/tickets/user/:email - Fetch tickets for a specific user
router.get('/user/:email', async (req, res) => {
  try {
    const { email } = req.params;
    const tickets = await prisma.ticket.findMany({
      where: { email },
      orderBy: { updatedAt: 'desc' },
    });
    res.json(tickets);
  } catch (error) {
    console.error('Error fetching user tickets:', error);
    res.status(500).json({ error: 'Internal server error while fetching user tickets.' });
  }
});

// PATCH /api/tickets/:id - Update ticket status
router.patch('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    
    if (!status) {
      return res.status(400).json({ error: 'Status is required' });
    }

    const ticket = await prisma.ticket.update({
      where: { id },
      data: { status },
    });

    res.json({ message: 'Ticket updated successfully', ticket });
  } catch (error) {
    console.error('Error updating ticket:', error);
    res.status(500).json({ error: 'Internal server error while updating ticket.' });
  }
});

export default router;
