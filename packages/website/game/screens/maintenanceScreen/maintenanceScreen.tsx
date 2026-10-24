import type { MaintenanceScreenProps } from './types';

import { gamePaths } from '@game/navigation/gamePaths';

import { SignOutButton } from '@/components/signOutButton/signOutButton';

export function MaintenanceScreen({ signedIn }: MaintenanceScreenProps) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-admin-page px-4 py-12 text-admin-ink">
      <main className="flex w-full max-w-[560px] flex-col items-center gap-6 text-center">
        <span
          aria-hidden
          className="flex size-14 items-center justify-center rounded-xl border-b-4 border-site-amber bg-site-red font-display text-2xl font-bold text-white"
        >
          RB
        </span>
        <div className="flex flex-col gap-3">
          <span className="text-[13px] font-semibold uppercase tracking-[1.5px] text-site-amber">
            Pausa técnica
          </span>
          <h1 className="m-0 font-display text-[40px] font-bold uppercase leading-[1.05] tracking-[0.5px] min-[760px]:text-5xl">
            Jogo em manutenção
          </h1>
          <p className="m-0 text-[17px] leading-[1.55] text-admin-soft">
            O Redzone Boss está fechado por um tempo enquanto fazemos uma manutenção. Sua franquia e
            seus jogos continuam salvos. Volte daqui a pouco.
          </p>
        </div>
        <div className="flex flex-wrap justify-center gap-3">
          <a
            href={gamePaths.site}
            className="inline-flex min-h-11 items-center rounded-lg border-b-[3px] border-site-amber bg-site-red px-[22px] text-sm font-bold uppercase tracking-wider text-white"
          >
            Voltar ao site
          </a>
          {signedIn && (
            <SignOutButton className="min-h-11 rounded-lg border border-admin-field px-[22px] text-sm font-semibold text-admin-ink hover:bg-admin-active disabled:opacity-60">
              Sair da conta
            </SignOutButton>
          )}
        </div>
      </main>
    </div>
  );
}
