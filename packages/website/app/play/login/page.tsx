import { Suspense } from 'react';

import { LoginScreen } from '@game/screens/loginScreen/loginScreen';
import { readOAuthProviders } from '@game/server/auth/readOAuthProviders';

async function LoginWithProviders() {
  return <LoginScreen providers={await readOAuthProviders()} />;
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginWithProviders />
    </Suspense>
  );
}
