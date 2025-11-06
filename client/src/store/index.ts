import { create } from 'zustand';
import type { User, Event, StudySession, StudyStats } from '../types';

interface AppState {
  user: User | null;
  events: Event[];
  studySessions: StudySession[];
  studyStats: StudyStats | null;
  isLoading: boolean;
  error: string | null;

  // Actions
  setUser: (user: User | null) => void;
  setEvents: (events: Event[]) => void;
  addEvent: (event: Event) => void;
  updateEvent: (id: string, event: Partial<Event>) => void;
  removeEvent: (id: string) => void;
  setStudySessions: (sessions: StudySession[]) => void;
  addStudySession: (session: StudySession) => void;
  updateStudySession: (id: string, session: Partial<StudySession>) => void;
  removeStudySession: (id: string) => void;
  setStudyStats: (stats: StudyStats) => void;
  setLoading: (isLoading: boolean) => void;
  setError: (error: string | null) => void;
  reset: () => void;
}

const initialState = {
  user: null,
  events: [],
  studySessions: [],
  studyStats: null,
  isLoading: false,
  error: null,
};

export const useAppStore = create<AppState>((set) => ({
  ...initialState,

  setUser: (user) => set({ user }),

  setEvents: (events) => set({ events }),

  addEvent: (event) =>
    set((state) => ({
      events: [...state.events, event],
    })),

  updateEvent: (id, updatedEvent) =>
    set((state) => ({
      events: state.events.map((event) =>
        event.id === id ? { ...event, ...updatedEvent } : event
      ),
    })),

  removeEvent: (id) =>
    set((state) => ({
      events: state.events.filter((event) => event.id !== id),
    })),

  setStudySessions: (sessions) => set({ studySessions: sessions }),

  addStudySession: (session) =>
    set((state) => ({
      studySessions: [...state.studySessions, session],
    })),

  updateStudySession: (id, updatedSession) =>
    set((state) => ({
      studySessions: state.studySessions.map((session) =>
        session.id === id ? { ...session, ...updatedSession } : session
      ),
    })),

  removeStudySession: (id) =>
    set((state) => ({
      studySessions: state.studySessions.filter((session) => session.id !== id),
    })),

  setStudyStats: (stats) => set({ studyStats: stats }),

  setLoading: (isLoading) => set({ isLoading }),

  setError: (error) => set({ error }),

  reset: () => set(initialState),
}));
