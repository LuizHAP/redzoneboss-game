import { createFileRoute, Link } from '@tanstack/react-router';
import { ArrowLeft } from 'lucide-react';

import { QuickStartGuide } from '@/components/onboarding/quickStartGuide';
import { Button } from '@/components/ui/button/button';

export const Route = createFileRoute('/help')({
  component: HelpPage,
});

function HelpPage() {
  return (
    <div className="page">
      <header className="page-header">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <h1 className="page-title">Help & Quick Start Guide</h1>
          <Link to="/dashboard">
            <Button variant="outline" size="sm">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Dashboard
            </Button>
          </Link>
        </div>
      </header>
      <main className="page-content">
        <div className="max-w-4xl mx-auto">
          <QuickStartGuide />
        </div>
      </main>
    </div>
  );
}
