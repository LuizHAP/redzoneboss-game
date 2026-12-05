'use client';

import { Button } from '@game/components/ui/button/button';

interface DemoNoticeProps {
  message: string;
}

export function DemoNotice({ message }: DemoNoticeProps) {
  return (
    <main className="page-content flex flex-col items-center gap-4 px-4 py-16 text-center">
      <p role="alert" className="max-w-md text-base">
        {message}.
      </p>
      <Button onClick={() => window.location.reload()}>Tentar de novo</Button>
    </main>
  );
}
