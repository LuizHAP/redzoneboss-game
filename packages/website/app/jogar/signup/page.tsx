import { Suspense } from 'react';

import { SignupScreen } from '@game/screens/signupScreen/signupScreen';

export default function SignupPage() {
  return (
    <Suspense>
      <SignupScreen />
    </Suspense>
  );
}
