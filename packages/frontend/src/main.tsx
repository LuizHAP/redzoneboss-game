import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider, createRouter } from '@tanstack/react-router';

// Import the generated route tree
import { routeTree } from './routeTree.gen';

// Import auth provider
import { AuthProvider } from './lib/auth';

// Import franchise provider
import { FranchiseProvider } from './lib/franchise';

// Import onboarding provider
import { OnboardingProvider } from './lib/onboarding';

// Import theme provider
import { ThemeProvider } from './components/ThemeProvider';

// Import global styles
import './styles/globals.css';

// Create a new router instance
const router = createRouter({ routeTree });

// Register the router instance for type safety
declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}

// Render the app
const rootElement = document.getElementById('root');
if (rootElement && !rootElement.innerHTML) {
  const root = createRoot(rootElement);
  root.render(
    <StrictMode>
      <ThemeProvider>
        <AuthProvider>
          <FranchiseProvider>
            <OnboardingProvider>
              <RouterProvider router={router} />
            </OnboardingProvider>
          </FranchiseProvider>
        </AuthProvider>
      </ThemeProvider>
    </StrictMode>
  );
}
