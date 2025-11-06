import { Request } from 'express';
import { User } from '@prisma/client';

export interface AuthenticatedRequest extends Request {
  user?: User;
}

export interface GoogleTokens {
  access_token: string;
  refresh_token?: string;
  expiry_date?: number;
}

export interface MicrosoftTokens {
  accessToken: string;
  refreshToken?: string;
  expiresOn?: number;
}

export interface CalendarEvent {
  id: string;
  title: string;
  description?: string;
  location?: string;
  startTime: Date;
  endTime: Date;
  allDay: boolean;
  source: 'GOOGLE' | 'MICROSOFT' | 'CUSTOM';
  externalId?: string;
}

export interface SyncResult {
  success: boolean;
  eventsSynced: number;
  errors?: string[];
}

export interface UserWithPreferences extends User {
  preferences?: {
    syncGoogleCalendar: boolean;
    syncMicrosoftCalendar: boolean;
  } | null;
}
