import { useCallback, useState, type FormEvent } from 'react';

import { useCaptchaToken } from '@game/components/auth/captchaCheck/useCaptchaToken';
import { getAccountCopy } from '@game/lib/accountCopy/getAccountCopy';
import { useAuth } from '@game/lib/auth';
import { authErrorText } from '@game/lib/authErrors/authErrorText';
import type { AuthErrorView } from '@game/lib/authErrors/types';

export function useSignupForm(returnUrl?: string) {
  const { signUp, isLoading, error, clearError } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [formError, setFormError] = useState<AuthErrorView | null>(null);
  const [succeeded, setSucceeded] = useState(false);
  const captcha = useCaptchaToken();
  const { local } = getAccountCopy().errors;

  const check = useCallback((): string | null => {
    if (!email.trim()) return local.emailRequired;
    if (!password) return local.passwordRequired;
    if (password.length < 6) return local.passwordTooShort;
    if (password !== confirmPassword) return local.passwordsDiffer;
    if (captcha.required && captcha.token === null) return local.captchaIncomplete;
    return null;
  }, [email, password, confirmPassword, local, captcha]);

  const submit = useCallback(async () => {
    setFormError(null);
    setSucceeded(false);
    clearError();
    const refused = check();
    if (refused !== null) {
      setFormError({ code: 'local_validation', text: refused });
      return;
    }
    const { error: signUpError } = await signUp(
      email,
      password,
      returnUrl,
      captcha.token ?? undefined
    );
    captcha.reset();
    if (!signUpError) {
      setSucceeded(true);
      setEmail('');
      setPassword('');
      setConfirmPassword('');
    }
  }, [check, clearError, signUp, email, password, captcha, returnUrl]);

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    submit().catch((err: unknown) => setFormError(authErrorText(err)));
  };

  return {
    email,
    setEmail,
    password,
    setPassword,
    confirmPassword,
    setConfirmPassword,
    isLoading,
    captcha,
    succeeded,
    handleSubmit,
    error: formError ?? (error ? authErrorText(error) : null),
  };
}
