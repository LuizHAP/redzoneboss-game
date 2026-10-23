import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';

import { ProtectedRoute } from '@game/components/protectedRoute';
import { gamePaths } from '@game/navigation/gamePaths';

// Sign-in and sign-up must stay reachable without a session, and the pages that read for the
// player on the server send a visitor without one to sign in themselves; every other screen needs
// one here.
const OPEN_PATHS = new Set<string>([
  gamePaths.entry,
  gamePaths.login,
  gamePaths.signup,
  gamePaths.forgotPassword,
  gamePaths.resetPassword,
  gamePaths.franchise,
  gamePaths.profile,
]);

export function GameSessionGuard({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  if (OPEN_PATHS.has(pathname)) {
    return <>{children}</>;
  }

  return <ProtectedRoute>{children}</ProtectedRoute>;
}
