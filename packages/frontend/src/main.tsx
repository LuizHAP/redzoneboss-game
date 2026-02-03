import { RouterProvider, createRouter } from '@tanstack/react-router';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

// Import the generated route tree
import { ThemeProvider } from './components/ThemeProvider';
import { AuthProvider } from './lib/auth';

// Import auth provider

// Import franchise provider
import { FranchiseProvider } from './lib/franchise';

// Import onboarding provider
import { OnboardingProvider } from './lib/onboarding';
import { routeTree } from './routeTree.gen';

// Import theme provider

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
