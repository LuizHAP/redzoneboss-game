'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

import { gamePaths } from '@game/navigation/gamePaths';

// The page sends the owner to the Central once the run ends, so asking again is enough.
const RECHECK_MS = 10_000;

export function CareerUpdatingScreen() {
  const router = useRouter();
  useEffect(() => {
    const timer = setInterval(() => router.refresh(), RECHECK_MS);
    return () => clearInterval(timer);
  }, [router]);

  return (
    <div className="flex min-h-[70vh] items-center justify-center bg-background px-4 py-12 text-foreground">
      <main className="flex w-full max-w-[560px] flex-col items-center gap-6 text-center">
        <span
          aria-hidden
          className="flex size-14 items-center justify-center rounded-xl bg-primary font-display text-2xl font-bold text-primary-foreground"
        >
          RB
        </span>
        <div className="flex flex-col gap-3">
          <span className="text-[13px] font-semibold uppercase tracking-[1.5px] text-primary">
            One moment
          </span>
          <h1 className="m-0 font-display text-[40px] font-bold uppercase leading-[1.05] tracking-[0.5px] min-[760px]:text-5xl">
            Career being updated
          </h1>
          <p className="m-0 text-[17px] leading-[1.55] text-muted-foreground">
            Your career's weeks are being played. This page goes back to your HQ on its own once it
            is done.
          </p>
        </div>
        <a
          href={gamePaths.site}
          className="inline-flex min-h-11 items-center rounded-lg border border-border px-[22px] text-sm font-semibold text-foreground hover:bg-muted"
        >
          Back to the site
        </a>
      </main>
    </div>
  );
}
