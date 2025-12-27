import { createFileRoute, Link } from '@tanstack/react-router';
import { APP_NAME, APP_VERSION } from '@endzone/shared';

export const Route = createFileRoute('/')({
  component: HomePage,
});

function HomePage() {
  return (
    <main className="main-container">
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
