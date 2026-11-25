'use client';

import { APP_NAME } from '@endzone/shared/constants/app';
import Link from 'next/link';

import { WhatsNewSection } from './components/whatsNewSection/whatsNewSection';
import type { AboutScreenProps } from './types';

import { Button } from '@game/components/ui/button/button';
import { Card, CardContent, CardHeader, CardTitle } from '@game/components/ui/card/card';
import { gamePaths } from '@game/navigation/gamePaths';

const WHATS_NEW_LIMIT = 5;

export function AboutScreen({ releases }: AboutScreenProps) {
  const latest = releases[0];
  return (
    <div className="page">
      <header className="page-header">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <h1 className="page-title">About {APP_NAME}</h1>
          <Link href={gamePaths.entry}>
            <Button variant="outline" size="sm">
              Back to Home
            </Button>
          </Link>
        </div>
      </header>
      <main className="page-content">
        <div className="max-w-2xl">
          <Card className="glass mb-6">
            <CardHeader>
              <CardTitle className="text-primary">About the Game</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground leading-relaxed">
                {APP_NAME} is a comprehensive football manager simulation game designed for NFL fans
                who want to experience the thrill of running their own franchise.
              </p>
            </CardContent>
          </Card>

          <Card className="glass mb-6">
            <CardHeader>
              <CardTitle className="text-primary">Technical Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {latest !== undefined && (
                <div className="flex items-center gap-2">
                  <span className="text-primary font-medium">Version:</span>
                  <span className="text-muted-foreground">{latest.version}</span>
                </div>
              )}
              <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                <span className="text-primary font-medium shrink-0">Built with:</span>
                <div className="flex flex-wrap gap-2">
                  {['React', 'Vite', 'TanStack Router', 'Tailwind CSS', 'Shadcn/UI'].map((tech) => (
                    <span
                      key={tech}
                      className="px-2 py-1 text-xs rounded-full bg-secondary text-secondary-foreground"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>

          {latest !== undefined && (
            <WhatsNewSection releases={releases.slice(0, WHATS_NEW_LIMIT)} />
          )}

          <nav className="mt-8">
            <Link href={gamePaths.entry}>
              <Button variant="gradient" className="w-full sm:w-auto">
                Back to Home
              </Button>
            </Link>
          </nav>
        </div>
      </main>
    </div>
  );
}
