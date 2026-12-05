'use client';

import Link from 'next/link';
import * as React from 'react';

import type { DemoInviteProps } from './types';

import { Button } from '@game/components/ui/button/button';
import { sendDemoFinished, sendDemoSignupClicked } from '@game/lib/demoGame/demoEvents';
import { demoGameOf, markDemoFinishedSent } from '@game/lib/demoGame/demoGames';
import { gamePaths } from '@game/navigation/gamePaths';

export function DemoInvite({ gameId, score }: DemoInviteProps) {
  React.useEffect(() => {
    if (!markDemoFinishedSent(gameId)) return;
    sendDemoFinished({
      homeScore: score.home,
      awayScore: score.away,
      how: demoGameOf(gameId)?.how ?? 'played',
    });
  }, [gameId, score.home, score.away]);

  return (
    <div className="space-y-3" data-testid="demo-invite">
      <div className="space-y-1 text-center">
        <p className="text-base font-semibold">Fim do 1º quarto</p>
        <p className="text-sm text-muted-foreground">
          Gostou? Crie sua conta para continuar: você assume um time, joga a temporada inteira e a
          primeira partida vem com um passo a passo.
        </p>
      </div>
      <Button asChild className="w-full" size="lg">
        <Link href={gamePaths.demoSignup} onClick={sendDemoSignupClicked}>
          Criar conta para continuar
        </Link>
      </Button>
      <Button
        variant="outline"
        className="w-full"
        onClick={() => window.location.assign(gamePaths.demo)}
      >
        Jogar de novo
      </Button>
    </div>
  );
}
