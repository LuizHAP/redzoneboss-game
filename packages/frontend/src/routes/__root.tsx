import { createRootRoute, Outlet } from '@tanstack/react-router';
import { TanStackRouterDevtools } from '@tanstack/router-devtools';
import { HelpMenu } from '@/components/onboarding';

export const Route = createRootRoute({
  component: RootLayout,
});

function RootLayout() {
  return (
    <>
      {/* Global Help Menu - Fixed position, accessible on all pages */}
      <div className="fixed top-2 left-2 sm:top-4 sm:left-4 z-50">
        <HelpMenu variant="ghost" size="icon" />
      </div>

      <Outlet />
      {import.meta.env.DEV && <TanStackRouterDevtools />}
    </>
  );
}
