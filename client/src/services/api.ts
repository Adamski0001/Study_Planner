import axios from 'axios';
import type {
  User,
  Event,
  StudySession,
  StudyStats,
  SyncLog,
  CreateEventPayload,
  UpdateEventPayload,
  CreateStudySessionPayload,
  UpdateStudySessionPayload,
  UserPreferences,
} from '../types';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const api = axios.create({
  baseURL: API_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Auth API
export const authAPI = {
  async getMe(): Promise<{ user: User }> {
    const { data } = await api.get('/api/auth/me');
    return data;
  },

  async logout(): Promise<void> {
    await api.post('/api/auth/logout');
  },

  async disconnectGoogle(): Promise<void> {
    await api.post('/api/auth/disconnect/google');
  },

  async disconnectMicrosoft(): Promise<void> {
    await api.post('/api/auth/disconnect/microsoft');
  },

  getGoogleAuthUrl(): string {
    return `${API_URL}/api/auth/google`;
  },

  getMicrosoftAuthUrl(): string {
    return `${API_URL}/api/auth/microsoft`;
  },
};

// Calendar API
export const calendarAPI = {
  async syncCalendars(): Promise<{ message: string; results: any }> {
    const { data } = await api.post('/api/calendar/sync');
    return data;
  },

  async getEvents(params?: {
    startDate?: string;
    endDate?: string;
    source?: string;
    category?: string;
  }): Promise<{ events: Event[] }> {
    const { data } = await api.get('/api/calendar/events', { params });
    return data;
  },

  async getEvent(id: string): Promise<{ event: Event }> {
    const { data } = await api.get(`/api/calendar/events/${id}`);
    return data;
  },

  async createEvent(payload: CreateEventPayload): Promise<{ event: Event }> {
    const { data } = await api.post('/api/calendar/events', payload);
    return data;
  },

  async updateEvent(id: string, payload: UpdateEventPayload): Promise<{ event: Event }> {
    const { data } = await api.put(`/api/calendar/events/${id}`, payload);
    return data;
  },

  async deleteEvent(id: string): Promise<void> {
    await api.delete(`/api/calendar/events/${id}`);
  },

  async getSyncLogs(): Promise<{ logs: SyncLog[] }> {
    const { data } = await api.get('/api/calendar/sync-logs');
    return data;
  },
};

// Study Sessions API
export const studySessionsAPI = {
  async getSessions(params?: {
    startDate?: string;
    endDate?: string;
    completed?: boolean;
  }): Promise<{ sessions: StudySession[] }> {
    const { data } = await api.get('/api/study-sessions', { params });
    return data;
  },

  async getStats(period?: 'day' | 'week' | 'month'): Promise<StudyStats> {
    const { data } = await api.get('/api/study-sessions/stats', {
      params: { period },
    });
    return data;
  },

  async createSession(payload: CreateStudySessionPayload): Promise<{ session: StudySession }> {
    const { data } = await api.post('/api/study-sessions', payload);
    return data;
  },

  async updateSession(
    id: string,
    payload: UpdateStudySessionPayload
  ): Promise<{ session: StudySession }> {
    const { data } = await api.put(`/api/study-sessions/${id}`, payload);
    return data;
  },

  async deleteSession(id: string): Promise<void> {
    await api.delete(`/api/study-sessions/${id}`);
  },
};

// Preferences API
export const preferencesAPI = {
  async getPreferences(): Promise<{ preferences: UserPreferences }> {
    const { data } = await api.get('/api/preferences');
    return data;
  },

  async updatePreferences(
    preferences: Partial<UserPreferences>
  ): Promise<{ preferences: UserPreferences }> {
    const { data } = await api.put('/api/preferences', preferences);
    return data;
  },
};

export default api;
