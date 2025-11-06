import { google } from 'googleapis';
import { OAuth2Client } from 'google-auth-library';
import { PrismaClient } from '@prisma/client';
import { CalendarEvent, SyncResult } from '../types';

const prisma = new PrismaClient();

export class GoogleCalendarService {
  private oauth2Client: OAuth2Client;

  constructor() {
    this.oauth2Client = new google.auth.OAuth2(
      process.env.GOOGLE_CLIENT_ID,
      process.env.GOOGLE_CLIENT_SECRET,
      process.env.GOOGLE_REDIRECT_URI
    );
  }

  getAuthUrl(): string {
    const scopes = [
      'https://www.googleapis.com/auth/calendar.readonly',
      'https://www.googleapis.com/auth/calendar.events',
      'https://www.googleapis.com/auth/userinfo.email',
      'https://www.googleapis.com/auth/userinfo.profile',
    ];

    return this.oauth2Client.generateAuthUrl({
      access_type: 'offline',
      scope: scopes,
      prompt: 'consent',
    });
  }

  async getTokensFromCode(code: string) {
    const { tokens } = await this.oauth2Client.getToken(code);
    return tokens;
  }

  async refreshAccessToken(refreshToken: string) {
    this.oauth2Client.setCredentials({
      refresh_token: refreshToken,
    });

    const { credentials } = await this.oauth2Client.refreshAccessToken();
    return credentials;
  }

  async getUserInfo(accessToken: string) {
    this.oauth2Client.setCredentials({
      access_token: accessToken,
    });

    const oauth2 = google.oauth2({ version: 'v2', auth: this.oauth2Client });
    const { data } = await oauth2.userinfo.get();
    return data;
  }

  async syncCalendar(userId: string): Promise<SyncResult> {
    try {
      const user = await prisma.user.findUnique({
        where: { id: userId },
      });

      if (!user?.googleAccessToken) {
        throw new Error('No Google access token found');
      }

      // Check if token is expired and refresh if needed
      let accessToken = user.googleAccessToken;
      if (user.googleTokenExpiry && new Date(user.googleTokenExpiry) < new Date()) {
        if (!user.googleRefreshToken) {
          throw new Error('No refresh token available');
        }
        const tokens = await this.refreshAccessToken(user.googleRefreshToken);
        accessToken = tokens.access_token!;

        await prisma.user.update({
          where: { id: userId },
          data: {
            googleAccessToken: accessToken,
            googleTokenExpiry: tokens.expiry_date ? new Date(tokens.expiry_date) : null,
          },
        });
      }

      this.oauth2Client.setCredentials({
        access_token: accessToken,
      });

      const calendar = google.calendar({ version: 'v3', auth: this.oauth2Client });

      // Fetch events from the last 30 days to next 90 days
      const timeMin = new Date();
      timeMin.setDate(timeMin.getDate() - 30);
      const timeMax = new Date();
      timeMax.setDate(timeMax.getDate() + 90);

      const response = await calendar.events.list({
        calendarId: 'primary',
        timeMin: timeMin.toISOString(),
        timeMax: timeMax.toISOString(),
        maxResults: 250,
        singleEvents: true,
        orderBy: 'startTime',
      });

      const events = response.data.items || [];
      let syncedCount = 0;

      // Upsert events to database
      for (const event of events) {
        if (!event.id || !event.start || !event.summary) continue;

        const startTime = event.start.dateTime
          ? new Date(event.start.dateTime)
          : new Date(event.start.date!);
        const endTime = event.end?.dateTime
          ? new Date(event.end.dateTime)
          : event.end?.date
          ? new Date(event.end.date)
          : new Date(startTime.getTime() + 60 * 60 * 1000);

        await prisma.event.upsert({
          where: {
            userId_source_googleEventId: {
              userId,
              source: 'GOOGLE',
              googleEventId: event.id,
            },
          },
          update: {
            title: event.summary,
            description: event.description || null,
            location: event.location || null,
            startTime,
            endTime,
            allDay: !!event.start.date,
            color: event.colorId || null,
          },
          create: {
            userId,
            title: event.summary,
            description: event.description || null,
            location: event.location || null,
            startTime,
            endTime,
            allDay: !!event.start.date,
            source: 'GOOGLE',
            googleEventId: event.id,
            color: event.colorId || null,
          },
        });

        syncedCount++;
      }

      await prisma.syncLog.create({
        data: {
          userId,
          source: 'GOOGLE',
          status: 'success',
          eventsSynced: syncedCount,
        },
      });

      return { success: true, eventsSynced: syncedCount };
    } catch (error) {
      console.error('Google Calendar sync error:', error);

      await prisma.syncLog.create({
        data: {
          userId,
          source: 'GOOGLE',
          status: 'error',
          message: error instanceof Error ? error.message : 'Unknown error',
          eventsSynced: 0,
        },
      });

      return {
        success: false,
        eventsSynced: 0,
        errors: [error instanceof Error ? error.message : 'Unknown error'],
      };
    }
  }

  async createEvent(userId: string, event: CalendarEvent) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user?.googleAccessToken) {
      throw new Error('No Google access token found');
    }

    this.oauth2Client.setCredentials({
      access_token: user.googleAccessToken,
    });

    const calendar = google.calendar({ version: 'v3', auth: this.oauth2Client });

    const response = await calendar.events.insert({
      calendarId: 'primary',
      requestBody: {
        summary: event.title,
        description: event.description,
        location: event.location,
        start: event.allDay
          ? { date: event.startTime.toISOString().split('T')[0] }
          : { dateTime: event.startTime.toISOString() },
        end: event.allDay
          ? { date: event.endTime.toISOString().split('T')[0] }
          : { dateTime: event.endTime.toISOString() },
      },
    });

    return response.data;
  }
}
