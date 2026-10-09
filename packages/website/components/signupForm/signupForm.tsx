'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { usePostHog } from 'posthog-js/react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';

import { SignupField } from './components/signupField/signupField';
import { SignupPitch } from './components/signupPitch/signupPitch';
import { SignupSuccess } from './components/signupSuccess/signupSuccess';
import { postSignup } from './postSignup';

import { Button } from '@/components/ui/button/button';
import { Input } from '@/components/ui/input/input';
import { Label } from '@/components/ui/label/label';
import { getTranslations, type Language } from '@/lib/i18n';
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

  const t = getTranslations(lang);

  const signupSchema = createSignupSchema(lang);

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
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
      reset();

      // Track signup event in PostHog
      posthog?.capture('newsletter_signup', {
        email: data.email,
        name: data.name,
        language: lang,
        timestamp: new Date().toISOString(),
      });

      // Reset success message after 5 seconds
      setTimeout(() => {
        setIsSuccess(false);
      }, 5000);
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
    <div className="max-w-5xl mx-auto">
      <div className="bg-card border-2 border-border rounded-2xl shadow-xl overflow-hidden">
        <div className="grid md:grid-cols-2 gap-0">
          <SignupPitch lang={lang} />

          {/* Form Section */}
          <div className="p-8 md:p-12">
            <div className="mb-6">
              <h3 className="text-2xl md:text-3xl font-bold mb-2">{t.signUpText}</h3>
              <p className="text-muted-foreground text-sm">
                {lang === 'pt-BR'
                  ? 'Cadastre-se para receber atualizações exclusivas'
                  : 'Sign up to receive exclusive updates'}
              </p>
            </div>

            <form onSubmit={(event) => void handleSubmit(onSubmit)(event)} className="space-y-5">
              {/* Honey pot field - hidden from users but visible to bots */}
              <div
                className="absolute left-[-9999px] opacity-0 pointer-events-none"
                aria-hidden="true"
              >
                <Label htmlFor="website">Website</Label>
                <Input
                  id="website"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  {...register('website')}
                />
              </div>

              <SignupField
                id="name"
                label={lang === 'pt-BR' ? 'Nome' : 'Name'}
                type="text"
                placeholder={lang === 'pt-BR' ? 'Seu nome' : 'Your name'}
                disabled={isSubmitting}
                error={errors.name}
                registration={register('name')}
              />

              <SignupField
                id="email"
                label={lang === 'pt-BR' ? 'Email' : 'Email'}
                type="email"
                placeholder={lang === 'pt-BR' ? 'seu@email.com' : 'your@email.com'}
                disabled={isSubmitting}
                error={errors.email}
                registration={register('email')}
              />

              {submitError && (
                <div className="p-3 rounded-md bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800">
                  <p className="text-sm text-red-600 dark:text-red-400 text-center">
                    {submitError}
                  </p>
                </div>
              )}

              <Button
                type="submit"
                size="lg"
                className="w-full bg-red-600 hover:bg-red-700 text-white h-12 text-base font-semibold shadow-lg hover:shadow-xl transition-all"
                disabled={isSubmitting}
              >
                {isSubmitting ? (lang === 'pt-BR' ? 'Cadastrando...' : 'Signing up...') : t.signUp}
              </Button>

              <p className="text-xs text-center text-muted-foreground pt-2">
                {lang === 'pt-BR'
                  ? 'Ao se cadastrar, você concorda em receber emails sobre o projeto.'
                  : 'By signing up, you agree to receive emails about the project.'}
              </p>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
