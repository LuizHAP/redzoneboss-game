'use client';

import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';

import { GuidedGameReplayCard } from '@game/components/help/guidedGameReplayCard/guidedGameReplayCard';
import { QuickStartGuide } from '@game/components/onboarding/quickStartGuide';
import { Button } from '@game/components/ui/button/button';
import { gamePaths } from '@game/navigation/gamePaths';

export function HelpScreen() {
  return (
    <div className="page">
      <header className="page-header">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <h1 className="page-title">Help & Quick Start Guide</h1>
          <Link href={gamePaths.dashboard}>
            <Button variant="outline" size="sm">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Dashboard
            </Button>
          </Link>
        </div>
      </header>
      <main className="page-content">
        <div className="max-w-4xl mx-auto space-y-4">
          <GuidedGameReplayCard />
          <QuickStartGuide />
        </div>
      </main>
    </div>
  );
}
