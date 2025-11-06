import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';
import listPlugin from '@fullcalendar/list';
import { Calendar, Plus, RefreshCw, Settings as SettingsIcon, LogOut } from 'lucide-react';
import { useAppStore } from '../store';
import { calendarAPI, authAPI, studySessionsAPI } from '../services/api';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Switch } from '../components/ui/switch';
import { Label } from '../components/ui/label';
import CreateEventDialog from '../components/CreateEventDialog';
import type { Event } from '../types';

export default function Dashboard() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user, events, setEvents, studyStats, setStudyStats } = useAppStore();
  const [isLoading, setIsLoading] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [filterGoogle, setFilterGoogle] = useState(true);
  const [filterMicrosoft, setFilterMicrosoft] = useState(true);
  const [filterCustom, setFilterCustom] = useState(true);

  useEffect(() => {
    loadEvents();
    loadStats();

    // Show success message if coming from auth
    if (searchParams.get('auth') === 'success') {
      // Could show a toast notification here
      console.log('Authentication successful!');
    }
  }, []);

  const loadEvents = async () => {
    setIsLoading(true);
    try {
      const { events } = await calendarAPI.getEvents();
      setEvents(events);
    } catch (error) {
      console.error('Failed to load events:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const loadStats = async () => {
    try {
      const stats = await studySessionsAPI.getStats('week');
      setStudyStats(stats);
    } catch (error) {
      console.error('Failed to load stats:', error);
    }
  };

  const handleSync = async () => {
    setIsSyncing(true);
    try {
      await calendarAPI.syncCalendars();
      await loadEvents();
    } catch (error) {
      console.error('Sync failed:', error);
    } finally {
      setIsSyncing(false);
    }
  };

  const handleLogout = async () => {
    try {
      await authAPI.logout();
      window.location.href = '/';
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };

  const handleEventClick = (info: any) => {
    // Handle event click - could open a detail modal
    console.log('Event clicked:', info.event);
  };

  const handleDateClick = (info: any) => {
    // Handle date click - could open create event dialog with pre-filled date
    console.log('Date clicked:', info.date);
    setShowCreateDialog(true);
  };

  // Filter events based on source toggles
  const filteredEvents = events.filter((event) => {
    if (event.source === 'GOOGLE' && !filterGoogle) return false;
    if (event.source === 'MICROSOFT' && !filterMicrosoft) return false;
    if (event.source === 'CUSTOM' && !filterCustom) return false;
    return true;
  });

  // Transform events for FullCalendar
  const calendarEvents = filteredEvents.map((event: Event) => ({
    id: event.id,
    title: event.title,
    start: event.startTime,
    end: event.endTime,
    allDay: event.allDay,
    backgroundColor: event.color || getSourceColor(event.source),
    borderColor: event.color || getSourceColor(event.source),
    extendedProps: {
      description: event.description,
      location: event.location,
      source: event.source,
      category: event.category,
    },
  }));

  function getSourceColor(source: string) {
    switch (source) {
      case 'GOOGLE':
        return '#4285F4';
      case 'MICROSOFT':
        return '#0078D4';
      case 'CUSTOM':
        return '#10B981';
      default:
        return '#6366F1';
    }
  }

  const formatDuration = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours}h ${mins}m`;
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="border-b bg-background">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Calendar className="h-6 w-6 text-primary" />
            <h1 className="text-xl font-bold">Study Planner</h1>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground hidden sm:inline">
              {user?.email}
            </span>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate('/settings')}
              title="Settings"
            >
              <SettingsIcon className="h-5 w-5" />
            </Button>
            <Button variant="ghost" size="icon" onClick={handleLogout} title="Logout">
              <LogOut className="h-5 w-5" />
            </Button>
          </div>
        </div>
      </header>

      <div className="flex-1 container mx-auto px-4 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Sidebar */}
          <div className="lg:col-span-1 space-y-4">
            {/* Quick Actions */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Quick Actions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <Button
                  className="w-full justify-start"
                  onClick={() => setShowCreateDialog(true)}
                >
                  <Plus className="mr-2 h-4 w-4" />
                  New Event
                </Button>
                <Button
                  className="w-full justify-start"
                  variant="outline"
                  onClick={handleSync}
                  disabled={isSyncing}
                >
                  <RefreshCw className={`mr-2 h-4 w-4 ${isSyncing ? 'animate-spin' : ''}`} />
                  Sync Calendars
                </Button>
              </CardContent>
            </Card>

            {/* Calendar Sources */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Calendar Sources</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label htmlFor="google-toggle" className="flex items-center gap-2">
                    <div
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: '#4285F4' }}
                    />
                    Google
                  </Label>
                  <Switch
                    id="google-toggle"
                    checked={filterGoogle}
                    onCheckedChange={setFilterGoogle}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <Label htmlFor="microsoft-toggle" className="flex items-center gap-2">
                    <div
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: '#0078D4' }}
                    />
                    Microsoft
                  </Label>
                  <Switch
                    id="microsoft-toggle"
                    checked={filterMicrosoft}
                    onCheckedChange={setFilterMicrosoft}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <Label htmlFor="custom-toggle" className="flex items-center gap-2">
                    <div
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: '#10B981' }}
                    />
                    Custom
                  </Label>
                  <Switch
                    id="custom-toggle"
                    checked={filterCustom}
                    onCheckedChange={setFilterCustom}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Study Statistics */}
            {studyStats && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">This Week</CardTitle>
                  <CardDescription>Study Statistics</CardDescription>
                </CardHeader>
                <CardContent className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Total Time:</span>
                    <span className="font-medium">{formatDuration(studyStats.totalDuration)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Sessions:</span>
                    <span className="font-medium">{studyStats.totalSessions}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Pomodoros:</span>
                    <span className="font-medium">{studyStats.totalPomodoros}</span>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Calendar */}
          <div className="lg:col-span-3">
            <Card>
              <CardContent className="p-6">
                {isLoading ? (
                  <div className="flex items-center justify-center h-96">
                    <RefreshCw className="h-8 w-8 animate-spin text-muted-foreground" />
                  </div>
                ) : (
                  <FullCalendar
                    plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin, listPlugin]}
                    initialView="dayGridMonth"
                    headerToolbar={{
                      left: 'prev,next today',
                      center: 'title',
                      right: 'dayGridMonth,timeGridWeek,timeGridDay,listWeek',
                    }}
                    events={calendarEvents}
                    eventClick={handleEventClick}
                    dateClick={handleDateClick}
                    editable={false}
                    selectable={true}
                    height="auto"
                    nowIndicator={true}
                  />
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Create Event Dialog */}
      <CreateEventDialog
        open={showCreateDialog}
        onOpenChange={setShowCreateDialog}
        onEventCreated={loadEvents}
      />
    </div>
  );
}
