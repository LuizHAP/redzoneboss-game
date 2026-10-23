import { Suspense } from 'react';

import { ForgotPasswordScreen } from '@game/screens/forgotPasswordScreen/forgotPasswordScreen';

export default function ForgotPasswordPage() {
  return (
    <Suspense>
      <ForgotPasswordScreen />
    </Suspense>
  );
}
