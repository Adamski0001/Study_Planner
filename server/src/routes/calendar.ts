import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticate } from '../middleware/auth';
import { GoogleCalendarService } from '../services/googleCalendar';
import { MicrosoftCalendarService } from '../services/microsoftCalendar';

const router = Router();
const prisma = new PrismaClient();
const googleService = new GoogleCalendarService();
const microsoftService = new MicrosoftCalendarService();

// Sync calendars
router.post('/sync', authenticate, async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
      include: { preferences: true },
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const results: any = {
      google: null,
      microsoft: null,
    };

    // Sync Google Calendar if enabled
    if (user.preferences?.syncGoogleCalendar && user.googleAccessToken) {
      results.google = await googleService.syncCalendar(user.id);
    }

    // Sync Microsoft Calendar if enabled
    if (user.preferences?.syncMicrosoftCalendar && user.microsoftAccessToken) {
      results.microsoft = await microsoftService.syncCalendar(user.id);
    }

    res.json({
      message: 'Calendar sync completed',
      results,
    });
  } catch (error) {
    console.error('Sync error:', error);
    res.status(500).json({ error: 'Failed to sync calendars' });
  }
});

// Get all events
router.get('/events', authenticate, async (req, res) => {
  try {
    const { startDate, endDate, source, category } = req.query;

    const where: any = {
      userId: req.user!.id,
    };

    if (startDate && endDate) {
      where.startTime = {
        gte: new Date(startDate as string),
        lte: new Date(endDate as string),
      };
    }

    if (source) {
      where.source = source;
    }

    if (category) {
      where.category = category;
    }

    const events = await prisma.event.findMany({
      where,
      orderBy: { startTime: 'asc' },
    });

    res.json({ events });
  } catch (error) {
    console.error('Fetch events error:', error);
    res.status(500).json({ error: 'Failed to fetch events' });
  }
});

// Get single event
router.get('/events/:id', authenticate, async (req, res) => {
  try {
    const event = await prisma.event.findFirst({
      where: {
        id: req.params.id,
        userId: req.user!.id,
      },
    });

    if (!event) {
      return res.status(404).json({ error: 'Event not found' });
    }

    res.json({ event });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch event' });
  }
});

// Create custom event
router.post('/events', authenticate, async (req, res) => {
  try {
    const {
      title,
      description,
      location,
      startTime,
      endTime,
      allDay,
      category,
      color,
      saveToCalendar,
    } = req.body;

    // Validate required fields
    if (!title || !startTime || !endTime) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    let externalEventId = null;

    // If user wants to save to an external calendar
    if (saveToCalendar === 'google') {
      const user = await prisma.user.findUnique({
        where: { id: req.user!.id },
      });

      if (user?.googleAccessToken) {
        const googleEvent = await googleService.createEvent(req.user!.id, {
          id: '',
          title,
          description,
          location,
          startTime: new Date(startTime),
          endTime: new Date(endTime),
          allDay: allDay || false,
          source: 'GOOGLE',
        });
        externalEventId = googleEvent.id;
      }
    } else if (saveToCalendar === 'microsoft') {
      const user = await prisma.user.findUnique({
        where: { id: req.user!.id },
      });

      if (user?.microsoftAccessToken) {
        const microsoftEvent = await microsoftService.createEvent(req.user!.id, {
          id: '',
          title,
          description,
          location,
          startTime: new Date(startTime),
          endTime: new Date(endTime),
          allDay: allDay || false,
          source: 'MICROSOFT',
        });
        externalEventId = microsoftEvent.id;
      }
    }

    // Create event in database
    const event = await prisma.event.create({
      data: {
        userId: req.user!.id,
        title,
        description,
        location,
        startTime: new Date(startTime),
        endTime: new Date(endTime),
        allDay: allDay || false,
        source: saveToCalendar === 'google' ? 'GOOGLE' : saveToCalendar === 'microsoft' ? 'MICROSOFT' : 'CUSTOM',
        category: category || 'OTHER',
        color,
        googleEventId: saveToCalendar === 'google' ? externalEventId : null,
        microsoftEventId: saveToCalendar === 'microsoft' ? externalEventId : null,
      },
    });

    res.status(201).json({ event });
  } catch (error) {
    console.error('Create event error:', error);
    res.status(500).json({ error: 'Failed to create event' });
  }
});

// Update event
router.put('/events/:id', authenticate, async (req, res) => {
  try {
    const { title, description, location, startTime, endTime, allDay, category, color } = req.body;

    const existingEvent = await prisma.event.findFirst({
      where: {
        id: req.params.id,
        userId: req.user!.id,
      },
    });

    if (!existingEvent) {
      return res.status(404).json({ error: 'Event not found' });
    }

    // Only allow updating custom events for now
    if (existingEvent.source !== 'CUSTOM') {
      return res.status(403).json({
        error: 'Cannot update synced events. Please update them in the original calendar.',
      });
    }

    const event = await prisma.event.update({
      where: { id: req.params.id },
      data: {
        title: title || existingEvent.title,
        description: description !== undefined ? description : existingEvent.description,
        location: location !== undefined ? location : existingEvent.location,
        startTime: startTime ? new Date(startTime) : existingEvent.startTime,
        endTime: endTime ? new Date(endTime) : existingEvent.endTime,
        allDay: allDay !== undefined ? allDay : existingEvent.allDay,
        category: category || existingEvent.category,
        color: color !== undefined ? color : existingEvent.color,
      },
    });

    res.json({ event });
  } catch (error) {
    console.error('Update event error:', error);
    res.status(500).json({ error: 'Failed to update event' });
  }
});

// Delete event
router.delete('/events/:id', authenticate, async (req, res) => {
  try {
    const event = await prisma.event.findFirst({
      where: {
        id: req.params.id,
        userId: req.user!.id,
      },
    });

    if (!event) {
      return res.status(404).json({ error: 'Event not found' });
    }

    // Only allow deleting custom events for now
    if (event.source !== 'CUSTOM') {
      return res.status(403).json({
        error: 'Cannot delete synced events. Please delete them in the original calendar.',
      });
    }

    await prisma.event.delete({
      where: { id: req.params.id },
    });

    res.json({ message: 'Event deleted successfully' });
  } catch (error) {
    console.error('Delete event error:', error);
    res.status(500).json({ error: 'Failed to delete event' });
  }
});

// Get sync logs
router.get('/sync-logs', authenticate, async (req, res) => {
  try {
    const logs = await prisma.syncLog.findMany({
      where: { userId: req.user!.id },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    res.json({ logs });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch sync logs' });
  }
});

export default router;
