import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { GoogleCalendarService } from '../services/googleCalendar';
import { MicrosoftCalendarService } from '../services/microsoftCalendar';
import { generateToken, setAuthCookie } from '../utils/auth';
import { authenticate } from '../middleware/auth';

const router = Router();
const prisma = new PrismaClient();
const googleService = new GoogleCalendarService();
const microsoftService = new MicrosoftCalendarService();

// Google OAuth routes
router.get('/google', (req, res) => {
  const authUrl = googleService.getAuthUrl();
  res.redirect(authUrl);
});

router.get('/google/callback', async (req, res) => {
  try {
    const { code } = req.query;

    if (!code || typeof code !== 'string') {
      return res.redirect(`${process.env.FRONTEND_URL}/auth/error?message=No code provided`);
    }

    const tokens = await googleService.getTokensFromCode(code);
    const userInfo = await googleService.getUserInfo(tokens.access_token!);

    // Create or update user
    let user = await prisma.user.findUnique({
      where: { email: userInfo.email! },
    });

    if (user) {
      user = await prisma.user.update({
        where: { id: user.id },
        data: {
          googleAccessToken: tokens.access_token!,
          googleRefreshToken: tokens.refresh_token || user.googleRefreshToken,
          googleTokenExpiry: tokens.expiry_date ? new Date(tokens.expiry_date) : null,
        },
      });
    } else {
      user = await prisma.user.create({
        data: {
          email: userInfo.email!,
          name: userInfo.name,
          googleAccessToken: tokens.access_token!,
          googleRefreshToken: tokens.refresh_token || null,
          googleTokenExpiry: tokens.expiry_date ? new Date(tokens.expiry_date) : null,
          preferences: {
            create: {
              syncGoogleCalendar: true,
            },
          },
        },
      });
    }

    // Update preferences to enable Google sync
    await prisma.userPreferences.upsert({
      where: { userId: user.id },
      update: { syncGoogleCalendar: true },
      create: {
        userId: user.id,
        syncGoogleCalendar: true,
      },
    });

    // Generate JWT token
    const token = generateToken(user.id);
    setAuthCookie(res, token);

    // Trigger initial sync
    googleService.syncCalendar(user.id).catch(console.error);

    res.redirect(`${process.env.FRONTEND_URL}/dashboard?auth=success`);
  } catch (error) {
    console.error('Google OAuth error:', error);
    res.redirect(
      `${process.env.FRONTEND_URL}/auth/error?message=${encodeURIComponent('Authentication failed')}`
    );
  }
});

// Microsoft OAuth routes
router.get('/microsoft', async (req, res) => {
  const authUrl = await microsoftService.getAuthUrl();
  res.redirect(authUrl);
});

router.get('/microsoft/callback', async (req, res) => {
  try {
    const { code } = req.query;

    if (!code || typeof code !== 'string') {
      return res.redirect(`${process.env.FRONTEND_URL}/auth/error?message=No code provided`);
    }

    const tokens = await microsoftService.getTokensFromCode(code);
    const userInfo = await microsoftService.getUserInfo(tokens.accessToken);

    // Create or update user
    let user = await prisma.user.findUnique({
      where: { email: userInfo.mail || userInfo.userPrincipalName },
    });

    if (user) {
      user = await prisma.user.update({
        where: { id: user.id },
        data: {
          microsoftAccessToken: tokens.accessToken,
          microsoftRefreshToken: tokens.refreshToken || user.microsoftRefreshToken,
          microsoftTokenExpiry: tokens.expiresOn ? new Date(tokens.expiresOn * 1000) : null,
        },
      });
    } else {
      user = await prisma.user.create({
        data: {
          email: userInfo.mail || userInfo.userPrincipalName,
          name: userInfo.displayName,
          microsoftAccessToken: tokens.accessToken,
          microsoftRefreshToken: tokens.refreshToken || null,
          microsoftTokenExpiry: tokens.expiresOn ? new Date(tokens.expiresOn * 1000) : null,
          preferences: {
            create: {
              syncMicrosoftCalendar: true,
            },
          },
        },
      });
    }

    // Update preferences to enable Microsoft sync
    await prisma.userPreferences.upsert({
      where: { userId: user.id },
      update: { syncMicrosoftCalendar: true },
      create: {
        userId: user.id,
        syncMicrosoftCalendar: true,
      },
    });

    // Generate JWT token
    const token = generateToken(user.id);
    setAuthCookie(res, token);

    // Trigger initial sync
    microsoftService.syncCalendar(user.id).catch(console.error);

    res.redirect(`${process.env.FRONTEND_URL}/dashboard?auth=success`);
  } catch (error) {
    console.error('Microsoft OAuth error:', error);
    res.redirect(
      `${process.env.FRONTEND_URL}/auth/error?message=${encodeURIComponent('Authentication failed')}`
    );
  }
});

// Get current user
router.get('/me', authenticate, async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
      select: {
        id: true,
        email: true,
        name: true,
        createdAt: true,
        preferences: true,
        googleAccessToken: false,
        googleRefreshToken: false,
        microsoftAccessToken: false,
        microsoftRefreshToken: false,
      },
    });

    res.json({ user });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch user data' });
  }
});

// Logout
router.post('/logout', (req, res) => {
  res.clearCookie('token');
  res.json({ message: 'Logged out successfully' });
});

// Disconnect Google account
router.post('/disconnect/google', authenticate, async (req, res) => {
  try {
    await prisma.user.update({
      where: { id: req.user!.id },
      data: {
        googleAccessToken: null,
        googleRefreshToken: null,
        googleTokenExpiry: null,
      },
    });

    await prisma.userPreferences.update({
      where: { userId: req.user!.id },
      data: { syncGoogleCalendar: false },
    });

    // Delete Google events
    await prisma.event.deleteMany({
      where: {
        userId: req.user!.id,
        source: 'GOOGLE',
      },
    });

    res.json({ message: 'Google account disconnected' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to disconnect Google account' });
  }
});

// Disconnect Microsoft account
router.post('/disconnect/microsoft', authenticate, async (req, res) => {
  try {
    await prisma.user.update({
      where: { id: req.user!.id },
      data: {
        microsoftAccessToken: null,
        microsoftRefreshToken: null,
        microsoftTokenExpiry: null,
      },
    });

    await prisma.userPreferences.update({
      where: { userId: req.user!.id },
      data: { syncMicrosoftCalendar: false },
    });

    // Delete Microsoft events
    await prisma.event.deleteMany({
      where: {
        userId: req.user!.id,
        source: 'MICROSOFT',
      },
    });

    res.json({ message: 'Microsoft account disconnected' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to disconnect Microsoft account' });
  }
});

export default router;
