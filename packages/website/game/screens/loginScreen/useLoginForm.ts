import { useCallback, useState, type FormEvent } from 'react';

import { useCaptchaToken } from '@game/components/auth/captchaCheck/useCaptchaToken';
import { getAccountCopy } from '@game/lib/accountCopy/getAccountCopy';
import { useAuth } from '@game/lib/auth';
import { authErrorText } from '@game/lib/authErrors/authErrorText';
import type { AuthErrorView } from '@game/lib/authErrors/types';
import { loadPage } from '@game/navigation/loadPage';
import { recordSignIn } from '@game/server/actions/me/recordSignIn';

function localError(text: string): AuthErrorView {
  return { code: 'local_validation', text };
}

export function useLoginForm(redirectUrl: string) {
  const { signIn, isLoading, error, clearError } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [formError, setFormError] = useState<AuthErrorView | null>(null);
  const captcha = useCaptchaToken();
  const { errors } = getAccountCopy();

  const submit = useCallback(async () => {
    setFormError(null);
    clearError();
    if (!email.trim()) {
      setFormError(localError(errors.local.emailRequired));
      return;
    }
    if (!password) {
      setFormError(localError(errors.local.passwordRequired));
      return;
    }
    if (captcha.required && captcha.token === null) {
      setFormError(localError(errors.local.captchaIncomplete));
      return;
    }
    const { error: signInError } = await signIn(email, password, captcha.token ?? undefined);
    captcha.reset();
    if (!signInError) {
      await recordSignIn();
      loadPage(redirectUrl);
    }
  }, [email, password, signIn, clearError, redirectUrl, errors, captcha]);

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    submit().catch((err: unknown) => setFormError(authErrorText(err)));
  };

  return {
    email,
    setEmail,
    password,
    setPassword,
    isLoading,
    captcha,
    handleSubmit,
    error: formError ?? (error ? authErrorText(error) : null),
  };
}
