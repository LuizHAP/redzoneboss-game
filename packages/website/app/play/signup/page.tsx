import { Suspense } from 'react';

import { SignupScreen } from '@game/screens/signupScreen/signupScreen';
import { readOAuthProviders } from '@game/server/auth/readOAuthProviders';

async function SignupWithProviders() {
  return <SignupScreen providers={await readOAuthProviders()} />;
}

export default function SignupPage() {
  return (
    <Suspense>
      <SignupWithProviders />
    </Suspense>
  );
}
