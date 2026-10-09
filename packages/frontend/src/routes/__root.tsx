import { createRootRoute, Outlet, Link } from '@tanstack/react-router';
import { TanStackRouterDevtools } from '@tanstack/router-devtools';
import { NuqsAdapter } from 'nuqs/adapters/tanstack-router';

import { CareerBar } from '@/components/career/careerBar/careerBar';
import { ThemeSwitcher } from '@/components/themeSwitcher/themeSwitcher';
import { CareerProvider } from '@/lib/career/careerProvider';

export const Route = createRootRoute({
  component: RootLayout,
});

function RootLayout() {
  return (
    <NuqsAdapter>
      <header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="flex h-14 items-center justify-between px-4">
          <Link to="/" className="flex items-center gap-2">
            <img src="/logo.png" alt="Redzone Boss" className="h-7 w-7" />
            <span className="font-bold text-foreground">Redzone Boss</span>
          </Link>
          <div className="flex items-center">
            <ThemeSwitcher />
          </div>
        </div>
      </header>
      <CareerProvider>
        <CareerBar />
        <Outlet />
      </CareerProvider>
      {import.meta.env.DEV && <TanStackRouterDevtools />}
    </NuqsAdapter>
  );
}
