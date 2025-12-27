import { createFileRoute, Link } from '@tanstack/react-router';
import { APP_NAME, APP_VERSION } from '@endzone/shared';
import { useAuth } from '@/lib/auth';
import { Button } from '@/components/ui/button';

export const Route = createFileRoute('/')({
  component: HomePage,
});

function HomePage() {
  const { user, signOut, isLoading, isConfigured } = useAuth();

  const handleSignOut = async () => {
    await signOut();
  };

  return (
    <main className="main-container">
      {/* Auth Status Bar */}
      {isConfigured && (
        <div className="fixed top-4 right-4 flex items-center gap-4" data-testid="auth-status">
          {user ? (
            <>
              <span className="text-sm text-muted-foreground" data-testid="user-email">
                {user.email}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={handleSignOut}
                disabled={isLoading}
                data-testid="logout-button"
              >
                {isLoading ? 'Signing out...' : 'Sign Out'}
              </Button>
            </>
          ) : (
            <>
              <Link to="/login">
                <Button variant="ghost" size="sm" data-testid="login-button">
                  Sign In
                </Button>
              </Link>
              <Link to="/signup">
                <Button variant="outline" size="sm" data-testid="signup-button">
                  Sign Up
                </Button>
              </Link>
            </>
          )}
        </div>
      )}

      <div className="hero">
        <h1 className="title">{APP_NAME}</h1>
        <p className="version">Version {APP_VERSION}</p>
        <p className="description">
          A comprehensive football manager simulation game for NFL fans. Take
          control of any NFL franchise and lead your team to Super Bowl victory!
        </p>
        <div className="features">
          <div className="feature-card">
            <h3>Franchise Management</h3>
            <p>Select and manage any NFL franchise</p>
          </div>
          <div className="feature-card">
            <h3>Roster Control</h3>
            <p>Manage your team with real NFL player data</p>
          </div>
          <div className="feature-card">
            <h3>Live Simulation</h3>
            <p>Experience play-by-play game simulations</p>
          </div>
          <div className="feature-card">
            <h3>Season Mode</h3>
            <p>Guide your team through a complete season</p>
          </div>
        </div>
        <nav className="nav">
          <Link to="/franchise" className="nav-link">
            Start Franchise
          </Link>
          <Link to="/about" className="nav-link">
            About
          </Link>
        </nav>
      </div>
    </main>
  );
}
