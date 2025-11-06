import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticate } from '../middleware/auth';

const router = Router();
const prisma = new PrismaClient();

// Get user preferences
router.get('/', authenticate, async (req, res) => {
  try {
    let preferences = await prisma.userPreferences.findUnique({
      where: { userId: req.user!.id },
    });

    if (!preferences) {
      preferences = await prisma.userPreferences.create({
        data: {
          userId: req.user!.id,
        },
      });
    }

    res.json({ preferences });
  } catch (error) {
    console.error('Fetch preferences error:', error);
    res.status(500).json({ error: 'Failed to fetch preferences' });
  }
});

// Update user preferences
router.put('/', authenticate, async (req, res) => {
  try {
    const {
      syncGoogleCalendar,
      syncMicrosoftCalendar,
      defaultView,
      showWeekends,
      theme,
      emailNotifications,
      deadlineReminders,
      reminderHours,
    } = req.body;

    const preferences = await prisma.userPreferences.upsert({
      where: { userId: req.user!.id },
      update: {
        syncGoogleCalendar:
          syncGoogleCalendar !== undefined ? syncGoogleCalendar : undefined,
        syncMicrosoftCalendar:
          syncMicrosoftCalendar !== undefined ? syncMicrosoftCalendar : undefined,
        defaultView: defaultView || undefined,
        showWeekends: showWeekends !== undefined ? showWeekends : undefined,
        theme: theme || undefined,
        emailNotifications: emailNotifications !== undefined ? emailNotifications : undefined,
        deadlineReminders: deadlineReminders !== undefined ? deadlineReminders : undefined,
        reminderHours: reminderHours !== undefined ? reminderHours : undefined,
      },
      create: {
        userId: req.user!.id,
        syncGoogleCalendar: syncGoogleCalendar || false,
        syncMicrosoftCalendar: syncMicrosoftCalendar || false,
        defaultView: defaultView || 'week',
        showWeekends: showWeekends !== undefined ? showWeekends : true,
        theme: theme || 'light',
        emailNotifications: emailNotifications !== undefined ? emailNotifications : true,
        deadlineReminders: deadlineReminders !== undefined ? deadlineReminders : true,
        reminderHours: reminderHours || 24,
      },
    });

    res.json({ preferences });
  } catch (error) {
    console.error('Update preferences error:', error);
    res.status(500).json({ error: 'Failed to update preferences' });
  }
});

export default router;
