import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';

import { ProtectedRoute } from '@game/components/protectedRoute';
import { gamePaths } from '@game/navigation/gamePaths';

// The entry decides where a visitor goes, and sign-in and sign-up must stay reachable without a
// session; every other screen needs one.
const OPEN_PATHS = new Set<string>([gamePaths.entry, gamePaths.login, gamePaths.signup]);

export function GameSessionGuard({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  if (OPEN_PATHS.has(pathname)) {
    return <>{children}</>;
  }

  return <ProtectedRoute>{children}</ProtectedRoute>;
}
