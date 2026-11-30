'use client';

import { Button } from '@game/components/ui/button/button';

import { ideaMessages } from '@/lib/ideas/ideaMessages';

export default function IdeasError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="page">
      <main className="page-content mx-auto w-full max-w-[1040px]">
        <div className="rounded-lg border bg-card p-4 sm:p-5">
          <p
            role="alert"
            className="mb-3 rounded-lg border border-red-600 bg-red-600/10 px-3.5 py-3 text-sm leading-snug"
          >
            {ideaMessages.loadFailed}
          </p>
          <Button variant="outline" className="min-h-11 font-bold" onClick={reset}>
            {ideaMessages.retry}
          </Button>
        </div>
      </main>
    </div>
  );
}
