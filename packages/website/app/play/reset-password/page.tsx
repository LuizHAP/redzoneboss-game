import { Suspense } from 'react';

import { ResetPasswordScreen } from '@game/screens/resetPasswordScreen/resetPasswordScreen';

export default function ResetPasswordPage() {
  return (
    <Suspense>
      <ResetPasswordScreen />
    </Suspense>
  );
}
