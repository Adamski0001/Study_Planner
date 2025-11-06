import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Calendar, Trash2 } from 'lucide-react';
import { useAppStore } from '../store';
import { authAPI, preferencesAPI } from '../services/api';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Switch } from '../components/ui/switch';
import { Label } from '../components/ui/label';
import type { UserPreferences } from '../types';

export default function Settings() {
  const navigate = useNavigate();
  const { user, setUser } = useAppStore();
  const [preferences, setPreferences] = useState<UserPreferences | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    loadPreferences();
  }, []);

  const loadPreferences = async () => {
    setIsLoading(true);
    try {
      const { preferences } = await preferencesAPI.getPreferences();
      setPreferences(preferences);
    } catch (error) {
      console.error('Failed to load preferences:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const updatePreference = async (updates: Partial<UserPreferences>) => {
    if (!preferences) return;

    setIsSaving(true);
    try {
      const { preferences: updatedPreferences } = await preferencesAPI.updatePreferences(updates);
      setPreferences(updatedPreferences);
    } catch (error) {
      console.error('Failed to update preferences:', error);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDisconnectGoogle = async () => {
    if (!confirm('Are you sure you want to disconnect your Google account? All Google Calendar events will be removed.')) {
      return;
    }

    try {
      await authAPI.disconnectGoogle();
      // Refresh user data
      const { user: updatedUser } = await authAPI.getMe();
      setUser(updatedUser);
    } catch (error) {
      console.error('Failed to disconnect Google:', error);
    }
  };

  const handleDisconnectMicrosoft = async () => {
    if (!confirm('Are you sure you want to disconnect your Microsoft account? All Outlook Calendar events will be removed.')) {
      return;
    }

    try {
      await authAPI.disconnectMicrosoft();
      // Refresh user data
      const { user: updatedUser } = await authAPI.getMe();
      setUser(updatedUser);
    } catch (error) {
      console.error('Failed to disconnect Microsoft:', error);
    }
  };

  const handleConnectGoogle = () => {
    window.location.href = authAPI.getGoogleAuthUrl();
  };

  const handleConnectMicrosoft = () => {
    window.location.href = authAPI.getMicrosoftAuthUrl();
  };

  const hasGoogleToken = user?.preferences?.syncGoogleCalendar || false;
  const hasMicrosoftToken = user?.preferences?.syncMicrosoftCalendar || false;

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full mx-auto mb-4" />
          <p className="text-muted-foreground">Loading settings...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b">
        <div className="container mx-auto px-4 py-4 flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate('/dashboard')}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="flex items-center gap-2">
            <Calendar className="h-6 w-6 text-primary" />
            <h1 className="text-xl font-bold">Settings</h1>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <div className="space-y-6">
          {/* Account Information */}
          <Card>
            <CardHeader>
              <CardTitle>Account Information</CardTitle>
              <CardDescription>Your account details</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label className="text-sm text-muted-foreground">Email</Label>
                <p className="font-medium">{user?.email}</p>
              </div>
              {user?.name && (
                <div>
                  <Label className="text-sm text-muted-foreground">Name</Label>
                  <p className="font-medium">{user.name}</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Connected Calendars */}
          <Card>
            <CardHeader>
              <CardTitle>Connected Calendars</CardTitle>
              <CardDescription>Manage your calendar integrations</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Google Calendar */}
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <svg className="w-5 h-5" viewBox="0 0 24 24">
                      <path
                        fill="#4285F4"
                        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                      />
                    </svg>
                    <Label className="font-medium">Google Calendar</Label>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {hasGoogleToken ? 'Connected' : 'Not connected'}
                  </p>
                </div>
                {hasGoogleToken ? (
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={handleDisconnectGoogle}
                  >
                    <Trash2 className="h-4 w-4 mr-2" />
                    Disconnect
                  </Button>
                ) : (
                  <Button size="sm" onClick={handleConnectGoogle}>
                    Connect
                  </Button>
                )}
              </div>

              {/* Microsoft Calendar */}
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <svg className="w-5 h-5" viewBox="0 0 24 24">
                      <path fill="#f25022" d="M1 1h10v10H1z" />
                      <path fill="#00a4ef" d="M13 1h10v10H13z" />
                      <path fill="#7fba00" d="M1 13h10v10H1z" />
                      <path fill="#ffb900" d="M13 13h10v10H13z" />
                    </svg>
                    <Label className="font-medium">Outlook Calendar</Label>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {hasMicrosoftToken ? 'Connected' : 'Not connected'}
                  </p>
                </div>
                {hasMicrosoftToken ? (
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={handleDisconnectMicrosoft}
                  >
                    <Trash2 className="h-4 w-4 mr-2" />
                    Disconnect
                  </Button>
                ) : (
                  <Button size="sm" onClick={handleConnectMicrosoft}>
                    Connect
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Display Preferences */}
          {preferences && (
            <Card>
              <CardHeader>
                <CardTitle>Display Preferences</CardTitle>
                <CardDescription>Customize how your calendar looks</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label htmlFor="show-weekends">Show Weekends</Label>
                  <Switch
                    id="show-weekends"
                    checked={preferences.showWeekends}
                    onCheckedChange={(checked) =>
                      updatePreference({ showWeekends: checked })
                    }
                    disabled={isSaving}
                  />
                </div>
              </CardContent>
            </Card>
          )}

          {/* Notification Preferences */}
          {preferences && (
            <Card>
              <CardHeader>
                <CardTitle>Notifications</CardTitle>
                <CardDescription>Manage your notification preferences</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label htmlFor="email-notifications">Email Notifications</Label>
                  <Switch
                    id="email-notifications"
                    checked={preferences.emailNotifications}
                    onCheckedChange={(checked) =>
                      updatePreference({ emailNotifications: checked })
                    }
                    disabled={isSaving}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <Label htmlFor="deadline-reminders">Deadline Reminders</Label>
                  <Switch
                    id="deadline-reminders"
                    checked={preferences.deadlineReminders}
                    onCheckedChange={(checked) =>
                      updatePreference({ deadlineReminders: checked })
                    }
                    disabled={isSaving}
                  />
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
