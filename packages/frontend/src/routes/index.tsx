import { APP_NAME, APP_VERSION, API_BASE_URL } from '@endzone/shared/constants/app';
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { Loader2, User, Users, Play, Trophy } from 'lucide-react';
import * as React from 'react';

import { Button } from '@/components/ui/button/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card/card';
import { useAuth } from '@/lib/auth';
import { useFranchise } from '@/lib/franchise';

export const Route = createFileRoute('/')({
  component: HomePage,
});

const features = [
  {
    icon: Users,
    title: 'Franchise Management',
    description: 'Select and manage any NFL franchise',
  },
  {
    icon: User,
    title: 'Roster Control',
    description: 'Manage your team with real NFL player data',
  },
  {
    icon: Play,
    title: 'Live Simulation',
    description: 'Experience play-by-play game simulations',
  },
  {
    icon: Trophy,
    title: 'Season Mode',
    description: 'Guide your team through a complete season',
  },
];

function HomePage() {
  const navigate = useNavigate();
  const { user, signOut, isLoading, isConfigured } = useAuth();
  const {
    selectedFranchise,
    hasSelectedFranchise,
    isLoading: isFranchiseLoading,
    isAuthenticated,
  } = useFranchise();

  const handleSignOut = async () => {
    await signOut();
  };

  // Only show franchise data when user is authenticated
  const showFranchiseData =
    isAuthenticated && !isFranchiseLoading && hasSelectedFranchise && selectedFranchise;

  // Auto-redirect to dashboard if franchise is selected and season is active
  React.useEffect(() => {
    const checkSeasonAndRedirect = async () => {
      if (showFranchiseData) {
        try {
          const response = await fetch(`${API_BASE_URL}/schedule/season/current`);
          if (response.ok) {
            const data = await response.json();
            if (data.success && data.data?.season) {
              const season = data.data.season;
              // If season exists and is active (not upcoming), redirect to dashboard
              if (season.status !== 'upcoming') {
                console.log('[HomePage] Active season found, redirecting to dashboard');
                void navigate({ to: '/dashboard' });
              }
            }
          }
        } catch (error) {
          console.log('[HomePage] Error checking season:', error);
        }
      }
    };

    checkSeasonAndRedirect().catch((err) =>
      console.error('[HomePage] checkSeasonAndRedirect:', err)
    );
  }, [showFranchiseData, navigate]);

  return (
    <main className="main-container">
      {/* Auth Status Bar */}
      <div
        className="fixed top-2 right-2 sm:top-4 sm:right-4 flex items-center gap-2 sm:gap-4 z-10"
        data-testid="auth-status"
      >
        <Link to="/profile">
          <Button
            variant="ghost"
            size="sm"
            data-testid="profile-button"
            className="text-xs sm:text-sm"
          >
            Profile
          </Button>
        </Link>
        {isConfigured && user ? (
          <>
            <span
              className="hidden sm:inline text-sm text-muted-foreground truncate max-w-[150px]"
              data-testid="user-email"
            >
              {user.email}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                void handleSignOut();
              }}
              disabled={isLoading}
              data-testid="logout-button"
              className="text-xs sm:text-sm"
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-1 h-3 w-3 animate-spin" />
                  <span className="hidden sm:inline">Signing out...</span>
                </>
              ) : (
                'Sign Out'
              )}
            </Button>
          </>
        ) : isConfigured ? (
          <>
            <Link to="/login">
              <Button
                variant="ghost"
                size="sm"
                data-testid="login-button"
                className="text-xs sm:text-sm"
              >
                Sign In
              </Button>
            </Link>
            <Link to="/signup">
              <Button
                variant="outline"
                size="sm"
                data-testid="signup-button"
                className="text-xs sm:text-sm"
              >
                Sign Up
              </Button>
            </Link>
          </>
        ) : null}
      </div>

      <div className="hero">
        <h1 className="title">{APP_NAME}</h1>
        <p className="version">Version {APP_VERSION}</p>
        <p className="description">
          A comprehensive football manager simulation game for NFL fans. Take control of any NFL
          franchise and lead your team to Super Bowl victory!
        </p>

        <div className="features">
          {features.map(({ icon: Icon, title, description }) => (
            <Card key={title} className="feature-card">
              <CardHeader className="pb-2">
                <div className="flex items-center gap-2">
                  <Icon className="h-5 w-5 text-primary" />
                  <CardTitle className="text-base sm:text-lg text-primary">{title}</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="pt-0">
                <p className="text-sm text-muted-foreground">{description}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        <nav className="nav">
          {showFranchiseData ? (
            <>
              <Link to="/dashboard">
                <Button variant="gradient" size="lg" className="w-full sm:w-auto">
                  Continue as {selectedFranchise.city} {selectedFranchise.name}
                </Button>
              </Link>
              <Link to="/franchise" search={{ change: true }}>
                <Button variant="outline" size="lg" className="w-full sm:w-auto">
                  Change Franchise
                </Button>
              </Link>
            </>
          ) : isAuthenticated ? (
            <Link to="/franchise" search={{}}>
              <Button variant="gradient" size="lg" className="w-full sm:w-auto">
                Start Franchise
              </Button>
            </Link>
          ) : isConfigured ? (
            <Link to="/login">
              <Button variant="gradient" size="lg" className="w-full sm:w-auto">
                Sign In to Start
              </Button>
            </Link>
          ) : (
            <Link to="/franchise" search={{}}>
              <Button variant="gradient" size="lg" className="w-full sm:w-auto">
                Start Franchise
              </Button>
            </Link>
          )}
          <Link to="/about">
            <Button variant="outline" size="lg" className="w-full sm:w-auto">
              About
            </Button>
          </Link>
        </nav>
      </div>
    </main>
  );
}
