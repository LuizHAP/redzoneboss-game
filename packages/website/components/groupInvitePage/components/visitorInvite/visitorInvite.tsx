import Link from 'next/link';

import type { VisitorInviteProps } from './types';

import { buttonVariants } from '@game/components/ui/button/button';
import { cn } from '@game/lib/utils';
import { gamePaths, loginWithReturnUrl } from '@game/navigation/gamePaths';

export function VisitorInvite({ returnUrl }: VisitorInviteProps) {
  return (
    <>
      <h1 className="font-display text-[22px] font-bold leading-tight sm:text-[26px]">
        Você foi convidado para um grupo no Redzone Boss.
      </h1>
      <p className="mt-2 text-[15px] text-muted-foreground">
        Entre ou crie sua conta para continuar. Depois você volta para entrar no grupo com este
        mesmo código.
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Link
          href={loginWithReturnUrl(returnUrl)}
          className={cn(buttonVariants({ size: 'lg' }), 'px-4 font-bold')}
        >
          Entrar
        </Link>
        <Link
          href={loginWithReturnUrl(returnUrl, gamePaths.signup)}
          className={cn(buttonVariants({ variant: 'outline', size: 'lg' }), 'px-4 font-bold')}
        >
          Criar conta
        </Link>
      </div>
    </>
  );
}
