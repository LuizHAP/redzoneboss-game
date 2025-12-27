import { createFileRoute, Link } from '@tanstack/react-router';
import { APP_NAME, APP_VERSION } from '@endzone/shared';

export const Route = createFileRoute('/about')({
  component: AboutPage,
});

function AboutPage() {
  return (
    <div className="page">
      <header className="page-header">
        <h1 className="page-title">About {APP_NAME}</h1>
      </header>
      <main className="page-content">
        <div style={{ maxWidth: '600px' }}>
          <p className="description">
            {APP_NAME} is a comprehensive football manager simulation game
            designed for NFL fans who want to experience the thrill of running
            their own franchise.
          </p>
          <div style={{ marginTop: '2rem', color: '#aaa' }}>
            <p>
              <strong style={{ color: '#00d9ff' }}>Version:</strong>{' '}
              {APP_VERSION}
            </p>
            <p style={{ marginTop: '0.5rem' }}>
              <strong style={{ color: '#00d9ff' }}>Built with:</strong> React,
              Vite, TanStack Router, Electron
            </p>
          </div>
          <nav className="nav" style={{ marginTop: '2rem' }}>
            <Link to="/" className="nav-link">
              Back to Home
            </Link>
          </nav>
        </div>
      </main>
    </div>
  );
}
