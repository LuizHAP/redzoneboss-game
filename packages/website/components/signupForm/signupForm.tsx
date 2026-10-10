'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { usePostHog } from 'posthog-js/react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';

import { FocusOnSignupHash } from './components/focusOnSignupHash/focusOnSignupHash';
import { SignupField } from './components/signupField/signupField';
import { SignupSuccess } from './components/signupSuccess/signupSuccess';
import { postSignup } from './postSignup';

import { siteButtonVariants } from '@/components/siteButton/siteButtonVariants';
import type { Language } from '@/lib/i18n';
import { getSiteCopy } from '@/lib/siteCopy/getSiteCopy';
import { cn } from '@/lib/utils';
import { createSignupSchema, type SignupFormData } from '@/lib/validations';

interface SignupFormProps {
  lang: Language;
}

function withFallback(message: string | undefined, fallback: string): string {
  return message !== undefined && message !== '' ? message : fallback;
}

export function SignupForm({ lang }: SignupFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const posthog = usePostHog();

  const t = getSiteCopy(lang);

  const signupSchema = createSignupSchema(lang);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<SignupFormData>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      name: '',
      email: '',
      website: '', // Honey pot field
    },
  });

  const onSubmit = async (data: SignupFormData) => {
    setSubmitError('');
    setIsSubmitting(true);

    try {
      const response = await postSignup(data);

      if (!response.ok) {
        if (response.status === 429) {
          setSubmitError(
            lang === 'pt-BR'
              ? 'Muitas tentativas. Por favor, aguarde alguns minutos antes de tentar novamente.'
              : withFallback(
                  response.error,
                  'Too many requests. Please wait a few minutes before trying again.'
                )
          );
        } else {
          setSubmitError(
            lang === 'pt-BR'
              ? withFallback(response.error, 'Erro ao cadastrar. Tente novamente.')
              : withFallback(response.error, 'Error signing up. Please try again.')
          );
        }
        setIsSubmitting(false);
        return;
      }

      setIsSuccess(true);

      // Track signup event in PostHog
      posthog?.capture('newsletter_signup', {
        email: data.email,
        name: data.name,
        language: lang,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      console.error('Error signing up:', error);
      setSubmitError(
        lang === 'pt-BR'
          ? 'Erro ao cadastrar. Tente novamente.'
          : 'Error signing up. Please try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isSuccess) {
    return <SignupSuccess lang={lang} />;
  }

  return (
    <form
      noValidate
      onSubmit={(event) => void handleSubmit(onSubmit)(event)}
      className="flex flex-col gap-4"
    >
      <FocusOnSignupHash fieldId="name" />
      <div>
        <h2 className="m-0 font-display text-[28px] font-semibold uppercase tracking-[0.04em] text-site-text">
          {t.suTitle}
        </h2>
        <p className="m-0 mt-1 text-[15px] text-site-body">{t.suSub}</p>
      </div>

      {/* Honey pot field - hidden from users but visible to bots */}
      <div className="pointer-events-none absolute left-[-9999px] opacity-0" aria-hidden="true">
        <label htmlFor="website">Website</label>
        <input id="website" type="text" tabIndex={-1} autoComplete="off" {...register('website')} />
      </div>

      <SignupField
        id="name"
        label={t.suName}
        type="text"
        placeholder="Vince"
        disabled={isSubmitting}
        error={errors.name}
        registration={register('name')}
      />

      <SignupField
        id="email"
        label={t.suEmail}
        type="email"
        placeholder="you@example.com"
        disabled={isSubmitting}
        error={errors.email}
        registration={register('email')}
      />

      {submitError && (
        <p role="alert" className="m-0 text-sm text-site-error">
          {submitError}
        </p>
      )}

      <button
        type="submit"
        disabled={isSubmitting}
        className={cn(
          siteButtonVariants({ tone: 'red' }),
          'h-[52px] w-full cursor-pointer font-display text-lg font-semibold tracking-[0.14em] disabled:cursor-wait disabled:opacity-70'
        )}
      >
        {isSubmitting ? t.suSending : t.suBtn}
      </button>

      <p className="m-0 text-[13px] text-site-muted">{t.suLegal}</p>
    </form>
  );
}
