import type { EyebrowProps } from './types';

export function Eyebrow({ children, withRule = false }: EyebrowProps) {
  return (
    <div className="flex items-center gap-2.5 font-display text-[13px] tracking-[0.16em] text-site-amber">
      {withRule && <span aria-hidden className="h-0.5 w-7 shrink-0 bg-site-amber" />}
      <span>{children}</span>
    </div>
  );
}
