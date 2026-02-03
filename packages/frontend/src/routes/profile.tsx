/**
 * User Profile Page Route
 *
 * Provides user profile viewing and editing capabilities,
 * including account settings and preferences.
 */

import { API_BASE_URL } from '@endzone/shared/constants/app';
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { Loader2, CheckCircle, X, ShieldAlert, RotateCcw } from 'lucide-react';
import * as React from 'react';

import { Alert, AlertDescription } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/Card';
import { Checkbox } from '@/components/ui/Checkbox';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/Select';
import { useAuth } from '@/lib/auth';
import { useOnboarding } from '@/lib/onboarding';

export const Route = createFileRoute('/profile')({
  component: ProfilePage,
});

interface UserProfile {
  user: {
    id: string;
    username: string;
    email: string | null;
    displayName: string | null;
    avatarUrl: string | null;
    createdAt: string;
    updatedAt: string;
    lastLoginAt: string | null;
  };
  favoriteTeam: {
    id: string;
    name: string;
    city: string;
    abbreviation: string;
    conference: string;
    division: string;
    logoUrl: string | null;
    primaryColor: string;
    secondaryColor: string;
  } | null;
  settings: {
    theme: 'light' | 'dark' | 'system';
    soundEnabled: boolean;
    notificationsEnabled: boolean;
    autoSaveEnabled: boolean;
    difficultyLevel: 'rookie' | 'pro' | 'all_pro' | 'all_madden';
    gameSpeed: 'slow' | 'normal' | 'fast';
  } | null;
}

type Theme = 'light' | 'dark' | 'system';
type DifficultyLevel = 'rookie' | 'pro' | 'all_pro' | 'all_madden';
type GameSpeed = 'slow' | 'normal' | 'fast';

function ProfilePage() {
  const { user: authUser, isLoading: authLoading, isConfigured } = useAuth();
  const navigate = useNavigate();
  const { resetTutorial, startTutorial } = useOnboarding();

  // Profile data state
  const [profile, setProfile] = React.useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  // Edit mode states
  const [isEditingProfile, setIsEditingProfile] = React.useState(false);
  const [isEditingSettings, setIsEditingSettings] = React.useState(false);
  const [isSaving, setIsSaving] = React.useState(false);
  const [saveSuccess, setSaveSuccess] = React.useState<string | null>(null);

  // Form state for profile editing
  const [formData, setFormData] = React.useState({
    username: '',
    email: '',
    displayName: '',
  });

  // Form state for settings editing
  const [settingsData, setSettingsData] = React.useState({
    theme: 'system' as Theme,
    soundEnabled: true,
    notificationsEnabled: true,
    autoSaveEnabled: true,
    difficultyLevel: 'pro' as DifficultyLevel,
    gameSpeed: 'normal' as GameSpeed,
  });

  // Track if we've already tried to create/sync the user
  const [hasAttemptedSync, setHasAttemptedSync] = React.useState(false);

  // Get the current user ID - require authentication
  const getCurrentUserId = React.useCallback(() => {
    if (authUser?.id) {
      return authUser.id;
    }
    return null;
  }, [authUser]);

  // Redirect unauthenticated users to login
  const isAuthenticated = isConfigured && authUser;
  const shouldRedirect = !authLoading && isConfigured && !authUser;

  // Fetch user profile on mount - only for authenticated users
  React.useEffect(() => {
    const fetchProfile = async () => {
      const userId = getCurrentUserId();

      // Don't fetch if user is not authenticated
      if (!userId) {
        setIsLoading(false);
        return;
      }

      try {
        setIsLoading(true);
        setError(null);

        console.log('[Profile] Fetching profile for user:', userId);

        // First, try to fetch the profile directly
        // The backend will automatically sync with Supabase if needed
        const response = await fetch(`${API_BASE_URL}/users/${userId}/profile`);

        if (!response.ok) {
          const errorData = await response.json();
          console.log('[Profile] Initial fetch failed:', response.status, errorData);

          if (response.status === 404 && !hasAttemptedSync) {
            // Profile not found, try to create/sync the user
            setHasAttemptedSync(true);
            const syncResult = await syncOrCreateUser(userId);

            if (syncResult.success) {
              // Retry fetching the profile
              const retryResponse = await fetch(`${API_BASE_URL}/users/${userId}/profile`);
              if (retryResponse.ok) {
                const data = await retryResponse.json();
                if (data.success) {
                  setProfile(data.data);
                  initFormData(data.data);
                  console.log('[Profile] Successfully loaded profile after sync');
                  return;
                }
              }
            }

            throw new Error(errorData.error?.message || 'Failed to fetch or create profile');
          } else {
            throw new Error(errorData.error?.message || 'Failed to fetch profile');
          }
        } else {
          const data = await response.json();
          if (data.success) {
            setProfile(data.data);
            initFormData(data.data);
            console.log('[Profile] Successfully loaded profile');
          }
        }
      } catch (err) {
        console.error('[Profile] Error fetching profile:', err);
        setError(err instanceof Error ? err.message : 'An error occurred');
      } finally {
        setIsLoading(false);
      }
    };

    if (!authLoading && isAuthenticated) {
      fetchProfile();
    } else if (!authLoading) {
      setIsLoading(false);
    }
  }, [authUser, authLoading, getCurrentUserId, hasAttemptedSync, isAuthenticated]);

  /**
   * Sync or create user in the backend
   * Only handles authenticated Supabase users
   */
  const syncOrCreateUser = async (userId: string): Promise<{ success: boolean; error?: string }> => {
    try {
      console.log('[Profile] Attempting to sync/create user:', userId);

      const userPayload = {
        id: userId,
        username: authUser?.email?.split('@')[0] || `user_${userId.substring(0, 8)}`,
        email: authUser?.email || null,
        displayName: authUser?.user_metadata?.full_name || null,
      };

      const response = await fetch(`${API_BASE_URL}/users`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(userPayload),
      });

      const data = await response.json();
      console.log('[Profile] Sync/create user response:', data);

      if (response.ok || data.success) {
        return { success: true };
      }

      return { success: false, error: data.error?.message || 'Failed to sync user' };
    } catch (err) {
      console.error('[Profile] Error syncing/creating user:', err);
      return { success: false, error: err instanceof Error ? err.message : 'Unknown error' };
    }
  };

  // Initialize form data from profile
  const initFormData = (profileData: UserProfile) => {
    setFormData({
      username: profileData.user.username || '',
      email: profileData.user.email || '',
      displayName: profileData.user.displayName || '',
    });

    if (profileData.settings) {
      setSettingsData({
        theme: profileData.settings.theme,
        soundEnabled: profileData.settings.soundEnabled,
        notificationsEnabled: profileData.settings.notificationsEnabled,
        autoSaveEnabled: profileData.settings.autoSaveEnabled,
        difficultyLevel: profileData.settings.difficultyLevel,
        gameSpeed: profileData.settings.gameSpeed,
      });
    }
  };

  // Handle profile form change
  const handleProfileChange = (field: keyof typeof formData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  // Handle settings form change
  const handleSettingsChange = (
    field: keyof typeof settingsData,
    value: string | boolean
  ) => {
    setSettingsData((prev) => ({ ...prev, [field]: value }));
  };

  // Save profile changes
  const handleSaveProfile = async () => {
    if (!profile) return;

    try {
      setIsSaving(true);
      setSaveSuccess(null);

      const response = await fetch(
        `${API_BASE_URL}/users/${profile.user.id}/profile`,
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            username: formData.username,
            email: formData.email || null,
            displayName: formData.displayName || null,
          }),
        }
      );

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error?.message || 'Failed to update profile');
      }

      const data = await response.json();
      if (data.success) {
        setProfile((prev) =>
          prev
            ? {
                ...prev,
                user: { ...prev.user, ...data.data.user },
              }
            : null
        );
        setIsEditingProfile(false);
        setSaveSuccess('Profile updated successfully!');
        setTimeout(() => setSaveSuccess(null), 3000);
      }
    } catch (err) {
      console.error('Error saving profile:', err);
      setError(err instanceof Error ? err.message : 'Failed to save profile');
    } finally {
      setIsSaving(false);
    }
  };

  // Save settings changes
  const handleSaveSettings = async () => {
    if (!profile) return;

    try {
      setIsSaving(true);
      setSaveSuccess(null);

      const response = await fetch(
        `${API_BASE_URL}/users/${profile.user.id}/settings`,
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(settingsData),
        }
      );

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error?.message || 'Failed to update settings');
      }

      const data = await response.json();
      if (data.success) {
        setProfile((prev) =>
          prev
            ? {
                ...prev,
                settings: data.data.settings,
              }
            : null
        );
        setIsEditingSettings(false);
        setSaveSuccess('Settings updated successfully!');
        setTimeout(() => setSaveSuccess(null), 3000);
      }
    } catch (err) {
      console.error('Error saving settings:', err);
      setError(err instanceof Error ? err.message : 'Failed to save settings');
    } finally {
      setIsSaving(false);
    }
  };

  // Cancel editing
  const handleCancelProfile = () => {
    if (profile) {
      setFormData({
        username: profile.user.username || '',
        email: profile.user.email || '',
        displayName: profile.user.displayName || '',
      });
    }
    setIsEditingProfile(false);
  };

  const handleCancelSettings = () => {
    if (profile?.settings) {
      setSettingsData({
        theme: profile.settings.theme,
        soundEnabled: profile.settings.soundEnabled,
        notificationsEnabled: profile.settings.notificationsEnabled,
        autoSaveEnabled: profile.settings.autoSaveEnabled,
        difficultyLevel: profile.settings.difficultyLevel,
        gameSpeed: profile.settings.gameSpeed,
      });
    }
    setIsEditingSettings(false);
  };

  // Handle replay tutorial
  const handleReplayTutorial = async () => {
    try {
      setIsSaving(true);
      setSaveSuccess(null);
      setError(null);

      // Reset tutorial progress
      await resetTutorial();

      // Navigate to dashboard
      await navigate({ to: '/dashboard' });

      // Start tutorial from the beginning
      startTutorial('franchise-selection', 'franchise-welcome');

      setSaveSuccess('Tutorial reset! Starting from the beginning...');
      setTimeout(() => setSaveSuccess(null), 3000);
    } catch (err) {
      console.error('Error replaying tutorial:', err);
      setError(err instanceof Error ? err.message : 'Failed to reset tutorial');
    } finally {
      setIsSaving(false);
    }
  };

  // Render loading state
  if (isLoading || authLoading) {
    return (
      <div className="page" data-testid="profile-page">
        <header className="page-header">
          <h1 className="page-title">User Profile</h1>
        </header>
        <main className="page-content">
          <div className="loading">
            <Loader2 className="h-10 w-10 animate-spin text-primary" />
          </div>
        </main>
      </div>
    );
  }

  // Render unauthenticated state - redirect to login
  if (shouldRedirect) {
    return (
      <div className="page" data-testid="profile-page">
        <header className="page-header">
          <h1 className="page-title">User Profile</h1>
        </header>
        <main className="page-content">
          <Card className="max-w-md mx-auto">
            <CardHeader className="text-center">
              <div className="flex justify-center mb-4">
                <ShieldAlert className="h-12 w-12 text-muted-foreground" />
              </div>
              <CardTitle>Authentication Required</CardTitle>
              <CardDescription>
                You must be signed in to view your profile.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4 items-center">
              <Link to="/login" search={{ returnUrl: '/profile' }}>
                <Button variant="gradient">Sign In</Button>
              </Link>
              <p className="text-sm text-muted-foreground">
                Don't have an account?{' '}
                <Link to="/signup" className="text-primary hover:underline font-medium">
                  Sign up
                </Link>
              </p>
              <Link to="/">
                <Button variant="ghost" size="sm">
                  Back to Home
                </Button>
              </Link>
            </CardContent>
          </Card>
        </main>
      </div>
    );
  }

  // Render error state
  if (error && !profile) {
    return (
      <div className="page" data-testid="profile-page">
        <header className="page-header">
          <h1 className="page-title">User Profile</h1>
        </header>
        <main className="page-content">
          <Alert variant="destructive" className="mb-4">
            <AlertDescription>Error: {error}</AlertDescription>
          </Alert>
          <Button
            variant="outline"
            onClick={() => window.location.reload()}
            className="mb-4"
          >
            Try Again
          </Button>
          <Link to="/">
            <Button variant="gradient">Back to Home</Button>
          </Link>
        </main>
      </div>
    );
  }

  return (
    <div className="page" data-testid="profile-page">
      <header className="page-header">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <h1 className="page-title">User Profile</h1>
          <Link to="/">
            <Button variant="outline" size="sm">
              Back to Home
            </Button>
          </Link>
        </div>
        <p className="text-sm sm:text-base text-muted-foreground mt-2">
          Manage your account settings and preferences.
        </p>
      </header>

      <main className="page-content">
        {/* Success Message */}
        {saveSuccess && (
          <Alert variant="success" className="mb-4" data-testid="success-message">
            <CheckCircle className="h-4 w-4" />
            <AlertDescription>{saveSuccess}</AlertDescription>
          </Alert>
        )}

        {/* Error Message */}
        {error && (
          <Alert variant="destructive" className="mb-4" data-testid="error-message">
            <AlertDescription className="flex items-center justify-between">
              <span>{error}</span>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setError(null)}
                className="h-auto p-1"
              >
                <X className="h-4 w-4" />
              </Button>
            </AlertDescription>
          </Alert>
        )}

        <div className="grid gap-6 md:grid-cols-2">
          {/* Profile Card */}
          <Card data-testid="profile-card">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Profile Information</CardTitle>
                {!isEditingProfile && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setIsEditingProfile(true)}
                    data-testid="edit-profile-button"
                  >
                    Edit
                  </Button>
                )}
              </div>
              <CardDescription>
                Your personal account information
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {isEditingProfile ? (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="username" className="text-muted-foreground">
                      Username
                    </Label>
                    <Input
                      id="username"
                      value={formData.username}
                      onChange={(e) =>
                        handleProfileChange('username', e.target.value)
                      }
                      placeholder="Enter username"
                      data-testid="username-input"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email" className="text-muted-foreground">
                      Email
                    </Label>
                    <Input
                      id="email"
                      type="email"
                      value={formData.email}
                      onChange={(e) =>
                        handleProfileChange('email', e.target.value)
                      }
                      placeholder="Enter email"
                      data-testid="email-input"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="displayName" className="text-muted-foreground">
                      Display Name
                    </Label>
                    <Input
                      id="displayName"
                      value={formData.displayName}
                      onChange={(e) =>
                        handleProfileChange('displayName', e.target.value)
                      }
                      placeholder="Enter display name"
                      data-testid="display-name-input"
                    />
                  </div>
                </>
              ) : (
                <>
                  <div className="space-y-1">
                    <p className="text-sm text-muted-foreground">Username</p>
                    <p className="font-medium" data-testid="username-value">
                      {profile?.user.username || 'Not set'}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm text-muted-foreground">Email</p>
                    <p className="font-medium" data-testid="email-value">
                      {profile?.user.email || 'Not set'}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm text-muted-foreground">Display Name</p>
                    <p className="font-medium" data-testid="display-name-value">
                      {profile?.user.displayName || 'Not set'}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm text-muted-foreground">Member Since</p>
                    <p className="font-medium">
                      {profile?.user.createdAt
                        ? new Date(profile.user.createdAt).toLocaleDateString()
                        : 'Unknown'}
                    </p>
                  </div>
                </>
              )}
            </CardContent>
            {isEditingProfile && (
              <CardFooter className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={handleCancelProfile}
                  disabled={isSaving}
                  data-testid="cancel-profile-button"
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleSaveProfile}
                  disabled={isSaving}
                  data-testid="save-profile-button"
                >
                  {isSaving ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    'Save Changes'
                  )}
                </Button>
              </CardFooter>
            )}
          </Card>

          {/* Favorite Team Card */}
          <Card data-testid="favorite-team-card">
            <CardHeader>
              <CardTitle>Favorite Team</CardTitle>
              <CardDescription>Your preferred NFL franchise</CardDescription>
            </CardHeader>
            <CardContent>
              {profile?.favoriteTeam ? (
                <div className="flex items-center gap-4">
                  <div
                    className="w-16 h-16 rounded-full flex items-center justify-center text-white text-xl font-bold shrink-0"
                    style={{
                      backgroundColor: profile.favoriteTeam.primaryColor,
                    }}
                  >
                    {profile.favoriteTeam.abbreviation}
                  </div>
                  <div className="min-w-0">
                    <p className="font-medium text-lg truncate" data-testid="team-name">
                      {profile.favoriteTeam.city} {profile.favoriteTeam.name}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {profile.favoriteTeam.conference}{' '}
                      {profile.favoriteTeam.division}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="text-center py-4">
                  <p className="text-muted-foreground mb-4">
                    No favorite team selected
                  </p>
                  <Link to="/franchise" search={{}}>
                    <Button variant="outline" data-testid="select-team-button">
                      Select a Team
                    </Button>
                  </Link>
                </div>
              )}
            </CardContent>
            {profile?.favoriteTeam && (
              <CardFooter>
                <Link to="/franchise" search={{ change: true }}>
                  <Button variant="outline" size="sm">
                    Change Team
                  </Button>
                </Link>
              </CardFooter>
            )}
          </Card>

          {/* Settings Card */}
          <Card className="md:col-span-2" data-testid="settings-card">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Game Settings</CardTitle>
                {!isEditingSettings && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setIsEditingSettings(true)}
                    data-testid="edit-settings-button"
                  >
                    Edit
                  </Button>
                )}
              </div>
              <CardDescription>
                Customize your game experience
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {/* Theme Setting */}
                <div className="space-y-2">
                  <Label className="text-muted-foreground">Theme</Label>
                  {isEditingSettings ? (
                    <Select
                      value={settingsData.theme}
                      onValueChange={(value: Theme) =>
                        handleSettingsChange('theme', value)
                      }
                    >
                      <SelectTrigger data-testid="theme-select">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="system">System</SelectItem>
                        <SelectItem value="light">Light</SelectItem>
                        <SelectItem value="dark">Dark</SelectItem>
                      </SelectContent>
                    </Select>
                  ) : (
                    <p className="font-medium capitalize" data-testid="theme-value">
                      {profile?.settings?.theme || 'System'}
                    </p>
                  )}
                </div>

                {/* Difficulty Setting */}
                <div className="space-y-2">
                  <Label className="text-muted-foreground">Difficulty</Label>
                  {isEditingSettings ? (
                    <Select
                      value={settingsData.difficultyLevel}
                      onValueChange={(value: DifficultyLevel) =>
                        handleSettingsChange('difficultyLevel', value)
                      }
                    >
                      <SelectTrigger data-testid="difficulty-select">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="rookie">Rookie</SelectItem>
                        <SelectItem value="pro">Pro</SelectItem>
                        <SelectItem value="all_pro">All-Pro</SelectItem>
                        <SelectItem value="all_madden">All-Madden</SelectItem>
                      </SelectContent>
                    </Select>
                  ) : (
                    <p className="font-medium" data-testid="difficulty-value">
                      {profile?.settings?.difficultyLevel
                        ?.replace('_', '-')
                        .split('-')
                        .map(
                          (word) =>
                            word.charAt(0).toUpperCase() + word.slice(1)
                        )
                        .join(' ') || 'Pro'}
                    </p>
                  )}
                </div>

                {/* Game Speed Setting */}
                <div className="space-y-2">
                  <Label className="text-muted-foreground">Game Speed</Label>
                  {isEditingSettings ? (
                    <Select
                      value={settingsData.gameSpeed}
                      onValueChange={(value: GameSpeed) =>
                        handleSettingsChange('gameSpeed', value)
                      }
                    >
                      <SelectTrigger data-testid="game-speed-select">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="slow">Slow</SelectItem>
                        <SelectItem value="normal">Normal</SelectItem>
                        <SelectItem value="fast">Fast</SelectItem>
                      </SelectContent>
                    </Select>
                  ) : (
                    <p className="font-medium capitalize" data-testid="game-speed-value">
                      {profile?.settings?.gameSpeed || 'Normal'}
                    </p>
                  )}
                </div>

                {/* Sound Setting */}
                <div className="space-y-2">
                  <Label className="text-muted-foreground">Sound</Label>
                  {isEditingSettings ? (
                    <div className="flex items-center gap-2">
                      <Checkbox
                        id="soundEnabled"
                        checked={settingsData.soundEnabled}
                        onCheckedChange={(checked) =>
                          handleSettingsChange('soundEnabled', !!checked)
                        }
                        data-testid="sound-checkbox"
                      />
                      <Label htmlFor="soundEnabled" className="cursor-pointer font-normal">
                        Enable sound effects
                      </Label>
                    </div>
                  ) : (
                    <p className="font-medium" data-testid="sound-value">
                      {profile?.settings?.soundEnabled ? 'Enabled' : 'Disabled'}
                    </p>
                  )}
                </div>

                {/* Notifications Setting */}
                <div className="space-y-2">
                  <Label className="text-muted-foreground">Notifications</Label>
                  {isEditingSettings ? (
                    <div className="flex items-center gap-2">
                      <Checkbox
                        id="notificationsEnabled"
                        checked={settingsData.notificationsEnabled}
                        onCheckedChange={(checked) =>
                          handleSettingsChange('notificationsEnabled', !!checked)
                        }
                        data-testid="notifications-checkbox"
                      />
                      <Label htmlFor="notificationsEnabled" className="cursor-pointer font-normal">
                        Enable notifications
                      </Label>
                    </div>
                  ) : (
                    <p className="font-medium" data-testid="notifications-value">
                      {profile?.settings?.notificationsEnabled
                        ? 'Enabled'
                        : 'Disabled'}
                    </p>
                  )}
                </div>

                {/* Auto-Save Setting */}
                <div className="space-y-2">
                  <Label className="text-muted-foreground">Auto-Save</Label>
                  {isEditingSettings ? (
                    <div className="flex items-center gap-2">
                      <Checkbox
                        id="autoSaveEnabled"
                        checked={settingsData.autoSaveEnabled}
                        onCheckedChange={(checked) =>
                          handleSettingsChange('autoSaveEnabled', !!checked)
                        }
                        data-testid="autosave-checkbox"
                      />
                      <Label htmlFor="autoSaveEnabled" className="cursor-pointer font-normal">
                        Enable auto-save
                      </Label>
                    </div>
                  ) : (
                    <p className="font-medium" data-testid="autosave-value">
                      {profile?.settings?.autoSaveEnabled
                        ? 'Enabled'
                        : 'Disabled'}
                    </p>
                  )}
                </div>
              </div>

              {/* Tutorial Section */}
              {!isEditingSettings && (
                <div className="mt-6 pt-6 border-t">
                  <div className="space-y-4">
                    <div>
                      <h3 className="text-sm font-medium mb-1">Tutorial</h3>
                      <p className="text-sm text-muted-foreground mb-4">
                        Replay the interactive tutorial to learn about game features
                      </p>
                    </div>
                    <Button
                      variant="outline"
                      onClick={handleReplayTutorial}
                      disabled={isSaving}
                      data-testid="replay-tutorial-button"
                    >
                      {isSaving ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Starting...
                        </>
                      ) : (
                        <>
                          <RotateCcw className="mr-2 h-4 w-4" />
                          Replay Tutorial
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
            {isEditingSettings && (
              <CardFooter className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={handleCancelSettings}
                  disabled={isSaving}
                  data-testid="cancel-settings-button"
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleSaveSettings}
                  disabled={isSaving}
                  data-testid="save-settings-button"
                >
                  {isSaving ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    'Save Settings'
                  )}
                </Button>
              </CardFooter>
            )}
          </Card>
        </div>
      </main>
    </div>
  );
}
