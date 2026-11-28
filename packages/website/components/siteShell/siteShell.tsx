import { siteBarlow, siteOswald } from './siteFonts';
import type { SiteShellProps } from './types';

export function SiteShell({ children }: SiteShellProps) {
  return (
    <div
      className={`site-shell ${siteBarlow.variable} ${siteOswald.variable} min-h-screen bg-site-page font-site text-base leading-normal text-site-text [color-scheme:dark]`}
    >
      {children}
    </div>
  );
}
