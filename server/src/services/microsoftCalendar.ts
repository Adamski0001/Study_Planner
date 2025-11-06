import { ConfidentialClientApplication } from '@azure/msal-node';
import { Client } from '@microsoft/microsoft-graph-client';
import { PrismaClient } from '@prisma/client';
import { CalendarEvent, SyncResult } from '../types';

const prisma = new PrismaClient();

export class MicrosoftCalendarService {
  private msalClient: ConfidentialClientApplication;

  constructor() {
    this.msalClient = new ConfidentialClientApplication({
      auth: {
        clientId: process.env.MICROSOFT_CLIENT_ID!,
        authority: `https://login.microsoftonline.com/${process.env.MICROSOFT_TENANT_ID}`,
        clientSecret: process.env.MICROSOFT_CLIENT_SECRET!,
      },
    });
  }

  getAuthUrl(): string {
    const authCodeUrlParameters = {
      scopes: ['user.read', 'calendars.read', 'calendars.readwrite', 'offline_access'],
      redirectUri: process.env.MICROSOFT_REDIRECT_URI!,
    };

    return this.msalClient.getAuthCodeUrl(authCodeUrlParameters);
  }

  async getTokensFromCode(code: string) {
    const tokenRequest = {
      code,
      scopes: ['user.read', 'calendars.read', 'calendars.readwrite', 'offline_access'],
      redirectUri: process.env.MICROSOFT_REDIRECT_URI!,
    };

    const response = await this.msalClient.acquireTokenByCode(tokenRequest);
    return response;
  }

  async refreshAccessToken(refreshToken: string) {
    const tokenRequest = {
      refreshToken,
      scopes: ['user.read', 'calendars.read', 'calendars.readwrite', 'offline_access'],
    };

    const response = await this.msalClient.acquireTokenByRefreshToken(tokenRequest);
    return response;
  }

  async getUserInfo(accessToken: string) {
    const client = Client.init({
      authProvider: (done) => {
        done(null, accessToken);
      },
    });

    const user = await client.api('/me').get();
    return user;
  }

  async syncCalendar(userId: string): Promise<SyncResult> {
    try {
      const user = await prisma.user.findUnique({
        where: { id: userId },
      });

      if (!user?.microsoftAccessToken) {
        throw new Error('No Microsoft access token found');
      }

      // Check if token is expired and refresh if needed
      let accessToken = user.microsoftAccessToken;
      if (user.microsoftTokenExpiry && new Date(user.microsoftTokenExpiry) < new Date()) {
        if (!user.microsoftRefreshToken) {
          throw new Error('No refresh token available');
        }
        const tokens = await this.refreshAccessToken(user.microsoftRefreshToken);
        accessToken = tokens.accessToken;

        await prisma.user.update({
          where: { id: userId },
          data: {
            microsoftAccessToken: accessToken,
            microsoftTokenExpiry: tokens.expiresOn ? new Date(tokens.expiresOn * 1000) : null,
          },
        });
      }

      const client = Client.init({
        authProvider: (done) => {
          done(null, accessToken);
        },
      });

      // Fetch events from the last 30 days to next 90 days
      const timeMin = new Date();
      timeMin.setDate(timeMin.getDate() - 30);
      const timeMax = new Date();
      timeMax.setDate(timeMax.getDate() + 90);

      const response = await client
        .api('/me/calendar/events')
        .select('subject,body,location,start,end,isAllDay,id')
        .filter(
          `start/dateTime ge '${timeMin.toISOString()}' and end/dateTime le '${timeMax.toISOString()}'`
        )
        .top(250)
        .orderby('start/dateTime')
        .get();

      const events = response.value || [];
      let syncedCount = 0;

      // Upsert events to database
      for (const event of events) {
        if (!event.id || !event.start || !event.subject) continue;

        const startTime = new Date(event.start.dateTime);
        const endTime = new Date(event.end.dateTime);

        await prisma.event.upsert({
          where: {
            userId_source_microsoftEventId: {
              userId,
              source: 'MICROSOFT',
              microsoftEventId: event.id,
            },
          },
          update: {
            title: event.subject,
            description: event.body?.content || null,
            location: event.location?.displayName || null,
            startTime,
            endTime,
            allDay: event.isAllDay || false,
          },
          create: {
            userId,
            title: event.subject,
            description: event.body?.content || null,
            location: event.location?.displayName || null,
            startTime,
            endTime,
            allDay: event.isAllDay || false,
            source: 'MICROSOFT',
            microsoftEventId: event.id,
          },
        });

        syncedCount++;
      }

      await prisma.syncLog.create({
        data: {
          userId,
          source: 'MICROSOFT',
          status: 'success',
          eventsSynced: syncedCount,
        },
      });

      return { success: true, eventsSynced: syncedCount };
    } catch (error) {
      console.error('Microsoft Calendar sync error:', error);

      await prisma.syncLog.create({
        data: {
          userId,
          source: 'MICROSOFT',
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

    if (!user?.microsoftAccessToken) {
      throw new Error('No Microsoft access token found');
    }

    const client = Client.init({
      authProvider: (done) => {
        done(null, user.microsoftAccessToken);
      },
    });

    const newEvent = {
      subject: event.title,
      body: {
        contentType: 'text',
        content: event.description || '',
      },
      location: {
        displayName: event.location || '',
      },
      start: {
        dateTime: event.startTime.toISOString(),
        timeZone: 'UTC',
      },
      end: {
        dateTime: event.endTime.toISOString(),
        timeZone: 'UTC',
      },
      isAllDay: event.allDay,
    };

    const response = await client.api('/me/calendar/events').post(newEvent);
    return response;
  }
}
