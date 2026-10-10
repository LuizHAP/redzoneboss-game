import type { FooterProps } from './types';

import { Wordmark } from '@/components/wordmark/wordmark';
import { getSiteCopy } from '@/lib/siteCopy/getSiteCopy';

export function Footer({ lang }: FooterProps) {
  return (
    <footer className="border-t border-site-rule bg-site-footer px-5">
      <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-4 py-7">
        <Wordmark size="footer" />
        <div className="text-[13px] text-site-muted">{getSiteCopy(lang).foot}</div>
      </div>
    </footer>
  );
}
