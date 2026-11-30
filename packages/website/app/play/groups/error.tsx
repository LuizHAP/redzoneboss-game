'use client';

import { Button } from '@game/components/ui/button/button';

export default function GroupsError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="page">
      <main className="page-content mx-auto flex w-full max-w-[1040px] flex-col items-start gap-3">
        <p role="alert" className="text-base font-semibold">
          Não foi possível carregar os grupos.
        </p>
        <Button type="button" size="lg" className="px-4 font-bold" onClick={reset}>
          Tentar de novo
        </Button>
      </main>
    </div>
  );
}
