import { ThemeProvider } from 'next-themes';
import type { ReactNode } from 'react';

// The game has no theme provider of its own: it lives inside app/layout.tsx's, configured the same.
export function SiteThemeProvider({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      {children}
    </ThemeProvider>
  );
}
