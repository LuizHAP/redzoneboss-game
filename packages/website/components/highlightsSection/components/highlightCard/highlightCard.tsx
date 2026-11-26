import type { HighlightCardProps } from './types';
import { formatHighlightDate } from '../../formatHighlightDate';

export function HighlightCard({ highlight }: HighlightCardProps) {
  const { headline, sentence, version, deployedAt } = highlight;

  return (
    <li className="flex flex-col gap-3 rounded-lg border border-t-[3px] border-site-edge border-t-site-amber bg-site-surface p-6">
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-2 text-[13px] text-site-muted">
        <span className="rounded bg-site-red px-2 py-0.5 font-display font-semibold tracking-[0.06em] text-white">
          v{version}
        </span>
        {deployedAt !== undefined && <span>{formatHighlightDate(deployedAt)}</span>}
      </div>
      <h3 className="m-0 font-display text-[22px] font-semibold uppercase leading-[1.1] tracking-[0.03em]">
        {headline}
      </h3>
      <p className="m-0 text-[15px] text-site-body [text-wrap:pretty]">{sentence}</p>
    </li>
  );
}
