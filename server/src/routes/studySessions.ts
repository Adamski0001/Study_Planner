import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticate } from '../middleware/auth';

const router = Router();
const prisma = new PrismaClient();

// Get all study sessions
router.get('/', authenticate, async (req, res) => {
  try {
    const { startDate, endDate, completed } = req.query;

    const where: any = {
      userId: req.user!.id,
    };

    if (startDate && endDate) {
      where.startedAt = {
        gte: new Date(startDate as string),
        lte: new Date(endDate as string),
      };
    }

    if (completed !== undefined) {
      where.completed = completed === 'true';
    }

    const sessions = await prisma.studySession.findMany({
      where,
      orderBy: { startedAt: 'desc' },
    });

    res.json({ sessions });
  } catch (error) {
    console.error('Fetch study sessions error:', error);
    res.status(500).json({ error: 'Failed to fetch study sessions' });
  }
});

// Get study statistics
router.get('/stats', authenticate, async (req, res) => {
  try {
    const { period } = req.query; // day, week, month

    let startDate = new Date();
    if (period === 'day') {
      startDate.setHours(0, 0, 0, 0);
    } else if (period === 'week') {
      startDate.setDate(startDate.getDate() - 7);
    } else if (period === 'month') {
      startDate.setMonth(startDate.getMonth() - 1);
    }

    const sessions = await prisma.studySession.findMany({
      where: {
        userId: req.user!.id,
        startedAt: {
          gte: startDate,
        },
      },
    });

    const totalDuration = sessions.reduce((sum, session) => sum + session.duration, 0);
    const totalSessions = sessions.length;
    const completedSessions = sessions.filter((s) => s.completed).length;
    const totalPomodoros = sessions.reduce((sum, session) => sum + session.pomodoroCount, 0);

    // Group by subject
    const bySubject: Record<string, number> = {};
    sessions.forEach((session) => {
      if (!bySubject[session.subject]) {
        bySubject[session.subject] = 0;
      }
      bySubject[session.subject] += session.duration;
    });

    res.json({
      totalDuration,
      totalSessions,
      completedSessions,
      totalPomodoros,
      bySubject,
    });
  } catch (error) {
    console.error('Fetch stats error:', error);
    res.status(500).json({ error: 'Failed to fetch statistics' });
  }
});

// Create study session
router.post('/', authenticate, async (req, res) => {
  try {
    const { subject, duration, pomodoroCount, breakTime, notes } = req.body;

    if (!subject) {
      return res.status(400).json({ error: 'Subject is required' });
    }

    const session = await prisma.studySession.create({
      data: {
        userId: req.user!.id,
        subject,
        duration: duration || 0,
        pomodoroCount: pomodoroCount || 0,
        breakTime: breakTime || 0,
        notes,
        startedAt: new Date(),
        completed: false,
      },
    });

    res.status(201).json({ session });
  } catch (error) {
    console.error('Create study session error:', error);
    res.status(500).json({ error: 'Failed to create study session' });
  }
});

// Update study session
router.put('/:id', authenticate, async (req, res) => {
  try {
    const { duration, pomodoroCount, breakTime, notes, completed } = req.body;

    const existingSession = await prisma.studySession.findFirst({
      where: {
        id: req.params.id,
        userId: req.user!.id,
      },
    });

    if (!existingSession) {
      return res.status(404).json({ error: 'Study session not found' });
    }

    const session = await prisma.studySession.update({
      where: { id: req.params.id },
      data: {
        duration: duration !== undefined ? duration : existingSession.duration,
        pomodoroCount: pomodoroCount !== undefined ? pomodoroCount : existingSession.pomodoroCount,
        breakTime: breakTime !== undefined ? breakTime : existingSession.breakTime,
        notes: notes !== undefined ? notes : existingSession.notes,
        completed: completed !== undefined ? completed : existingSession.completed,
        endedAt: completed && !existingSession.endedAt ? new Date() : existingSession.endedAt,
      },
    });

    res.json({ session });
  } catch (error) {
    console.error('Update study session error:', error);
    res.status(500).json({ error: 'Failed to update study session' });
  }
});

// Delete study session
router.delete('/:id', authenticate, async (req, res) => {
  try {
    const session = await prisma.studySession.findFirst({
      where: {
        id: req.params.id,
        userId: req.user!.id,
      },
    });

    if (!session) {
      return res.status(404).json({ error: 'Study session not found' });
    }

    await prisma.studySession.delete({
      where: { id: req.params.id },
    });

    res.json({ message: 'Study session deleted successfully' });
  } catch (error) {
    console.error('Delete study session error:', error);
    res.status(500).json({ error: 'Failed to delete study session' });
  }
});

export default router;
