export type EventSource = 'GOOGLE' | 'MICROSOFT' | 'CUSTOM';
export type EventCategory = 'SCHOOL' | 'PERSONAL' | 'DEADLINE' | 'EXAM' | 'ASSIGNMENT' | 'MEETING' | 'OTHER';

export interface User {
  id: string;
  email: string;
  name: string | null;
  createdAt: string;
  preferences: UserPreferences | null;
}

export interface UserPreferences {
  id: string;
  userId: string;
  syncGoogleCalendar: boolean;
  syncMicrosoftCalendar: boolean;
  defaultView: string;
  showWeekends: boolean;
  theme: string;
  emailNotifications: boolean;
  deadlineReminders: boolean;
  reminderHours: number;
  createdAt: string;
  updatedAt: string;
}

export interface Event {
  id: string;
  userId: string;
  title: string;
  description: string | null;
  location: string | null;
  startTime: string;
  endTime: string;
  allDay: boolean;
  source: EventSource;
  category: EventCategory;
  color: string | null;
  googleEventId: string | null;
  microsoftEventId: string | null;
  isRecurring: boolean;
  recurringRule: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface StudySession {
  id: string;
  userId: string;
  subject: string;
  duration: number;
  completed: boolean;
  pomodoroCount: number;
  breakTime: number;
  notes: string | null;
  startedAt: string;
  endedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface StudyStats {
  totalDuration: number;
  totalSessions: number;
  completedSessions: number;
  totalPomodoros: number;
  bySubject: Record<string, number>;
}

export interface SyncLog {
  id: string;
  userId: string;
  source: EventSource;
  status: string;
  message: string | null;
  eventsSynced: number;
  createdAt: string;
}

export interface CreateEventPayload {
  title: string;
  description?: string;
  location?: string;
  startTime: Date;
  endTime: Date;
  allDay?: boolean;
  category?: EventCategory;
  color?: string;
  saveToCalendar?: 'google' | 'microsoft' | 'none';
}

export interface UpdateEventPayload {
  title?: string;
  description?: string;
  location?: string;
  startTime?: Date;
  endTime?: Date;
  allDay?: boolean;
  category?: EventCategory;
  color?: string;
}

export interface CreateStudySessionPayload {
  subject: string;
  duration?: number;
  pomodoroCount?: number;
  breakTime?: number;
  notes?: string;
}

export interface UpdateStudySessionPayload {
  duration?: number;
  pomodoroCount?: number;
  breakTime?: number;
  notes?: string;
  completed?: boolean;
}
