import { Suspense } from 'react';

import { LoginScreen } from '@game/screens/loginScreen/loginScreen';

export default function LoginPage() {
  return (
    <Suspense>
      <LoginScreen />
    </Suspense>
  );
}
