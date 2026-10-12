import { PLATFORM_LABELS } from '@/components/partnerForm/partnerOptions';
import { supporters } from '@/lib/supporters/supporters';

export function SupporterList() {
  if (supporters.length === 0) {
    return (
      <div className="flex flex-col gap-3 rounded-xl border border-site-edge bg-site-surface p-7">
        <p className="m-0 font-display text-2xl font-semibold uppercase text-site-text">
          A lista começa agora
        </p>
        <p className="m-0 text-site-body">
          Os primeiros apoiadores aparecem aqui assim que trouxerem gente para o jogo.{' '}
          <a href="/partners" className="text-site-amber underline underline-offset-2">
            Conheça o programa de parceiros
          </a>
          .
        </p>
      </div>
    );
  }

  return (
    <ul className="m-0 grid list-none gap-4 p-0 min-[760px]:grid-cols-2">
      {supporters.map((supporter) => (
        <li
          key={supporter.profileUrl}
          className="flex flex-col gap-1 rounded-xl border border-site-edge bg-site-surface p-5"
        >
          <a
            href={supporter.profileUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="font-display text-xl font-semibold uppercase text-site-text hover:text-site-amber"
          >
            {supporter.name}
          </a>
          <span className="text-sm text-site-muted">{PLATFORM_LABELS[supporter.platform]}</span>
        </li>
      ))}
    </ul>
  );
}
