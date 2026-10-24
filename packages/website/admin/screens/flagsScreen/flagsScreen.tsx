import { FlagRow } from './components/flagRow/flagRow';
import type { FlagsScreenProps } from './types';

export function FlagsScreen({ flags }: FlagsScreenProps) {
  return (
    <main className="mx-auto flex max-w-[960px] flex-col gap-7 px-4 py-8 md:px-8">
      <div className="flex flex-col gap-1.5">
        <h1 className="font-display text-[40px] font-bold uppercase leading-none tracking-wide">
          Feature flags
        </h1>
        <p className="text-[15px] text-admin-muted">
          O que está ligado no site e no jogo agora. A mudança chega a todos em até 15 segundos.
        </p>
      </div>

      <section
        aria-label="Flags"
        className="overflow-hidden rounded-xl border border-admin-line bg-admin-surface"
      >
        {flags.length === 0 ? (
          <p className="p-[22px] text-sm text-admin-muted">Nenhuma flag no banco.</p>
        ) : (
          <ul className="divide-y divide-admin-line">
            {flags.map((flag) => (
              <li key={flag.key}>
                <FlagRow flag={flag} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
