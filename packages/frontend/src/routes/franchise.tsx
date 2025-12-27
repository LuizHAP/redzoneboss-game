import { createFileRoute, Link } from '@tanstack/react-router';

export const Route = createFileRoute('/franchise')({
  component: FranchisePage,
});

function FranchisePage() {
  return (
    <div className="page">
      <header className="page-header">
        <h1 className="page-title">Select Your Franchise</h1>
      </header>
      <main className="page-content">
        <p className="description">
          Choose your NFL team and begin your journey to the Super Bowl.
        </p>
        <p style={{ color: '#888', marginTop: '2rem' }}>
          Team selection coming soon...
        </p>
        <nav className="nav" style={{ marginTop: '2rem' }}>
          <Link to="/" className="nav-link">
            Back to Home
          </Link>
        </nav>
      </main>
    </div>
  );
}
