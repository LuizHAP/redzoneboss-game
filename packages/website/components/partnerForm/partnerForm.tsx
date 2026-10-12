'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';

import { PartnerSelect } from './components/partnerSelect/partnerSelect';
import { AUDIENCE_LABELS, PLATFORM_LABELS } from './partnerOptions';
import { postPartnerApplication } from './postPartnerApplication';

import { SignupField } from '@/components/signupForm/components/signupField/signupField';
import { siteButtonVariants } from '@/components/siteButton/siteButtonVariants';
import { cn } from '@/lib/utils';
import { partnerApplicationSchema, type PartnerApplicationFormData } from '@/lib/validations';

const SEND_FAILED = 'Não foi possível enviar. Tente de novo em alguns minutos.';

export function PartnerForm() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSent, setIsSent] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<PartnerApplicationFormData>({
    resolver: zodResolver(partnerApplicationSchema),
    defaultValues: { message: '', consent: false, website: '' },
  });

  const onSubmit = async (data: PartnerApplicationFormData) => {
    setSubmitError('');
    setIsSubmitting(true);
    const ok = await postPartnerApplication(data).catch(() => false);
    setIsSubmitting(false);
    if (ok) setIsSent(true);
    else setSubmitError(SEND_FAILED);
  };

  if (isSent) {
    return (
      <div className="flex flex-col gap-2 rounded-xl border border-site-edge bg-site-surface p-7">
        <p className="m-0 font-display text-3xl font-semibold uppercase text-site-text">
          Candidatura recebida
        </p>
        <p className="m-0 text-site-body">
          Obrigado! Vamos ler com calma e responder pelo email que você deixou.
        </p>
      </div>
    );
  }

  return (
    <form
      noValidate
      onSubmit={(event) => {
        void handleSubmit(onSubmit)(event);
      }}
      className="flex flex-col gap-5 rounded-xl border border-site-edge bg-site-surface p-7"
    >
      <div className="hidden" aria-hidden="true">
        <input type="text" tabIndex={-1} autoComplete="off" {...register('website')} />
      </div>
      <SignupField
        id="partner-name"
        label="NOME"
        type="text"
        placeholder="Seu nome"
        disabled={isSubmitting}
        error={errors.name}
        registration={register('name')}
      />
      <SignupField
        id="partner-email"
        label="EMAIL"
        type="email"
        placeholder="voce@exemplo.com"
        disabled={isSubmitting}
        error={errors.email}
        registration={register('email')}
      />
      <SignupField
        id="partner-profile"
        label="LINK DO PERFIL"
        type="url"
        placeholder="https://"
        disabled={isSubmitting}
        error={errors.profileUrl}
        registration={register('profileUrl')}
      />
      <div className="grid gap-5 min-[560px]:grid-cols-2">
        <PartnerSelect
          id="partner-platform"
          label="PLATAFORMA"
          options={PLATFORM_LABELS}
          disabled={isSubmitting}
          error={errors.platform}
          registration={register('platform')}
        />
        <PartnerSelect
          id="partner-audience"
          label="AUDIÊNCIA"
          options={AUDIENCE_LABELS}
          disabled={isSubmitting}
          error={errors.audience}
          registration={register('audience')}
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <label
          htmlFor="partner-message"
          className="text-xs font-semibold tracking-[0.1em] text-site-muted"
        >
          MENSAGEM (OPCIONAL)
        </label>
        <textarea
          id="partner-message"
          rows={4}
          disabled={isSubmitting}
          className="rounded-lg border border-site-edge bg-site-field px-3.5 py-3 font-site text-base text-white outline-none focus:border-site-amber"
          {...register('message')}
        />
        {errors.message !== undefined && (
          <p className="m-0 text-sm text-site-error">{errors.message.message}</p>
        )}
      </div>
      <div className="flex flex-col gap-1.5">
        <label className="flex items-start gap-3 text-sm text-site-body">
          <input type="checkbox" className="mt-1 size-4" {...register('consent')} />
          <span>
            Autorizo o contato do Redzone Boss sobre o programa de parceiros, conforme a{' '}
            <a href="/privacy" className="underline underline-offset-2 hover:text-site-text">
              política de privacidade
            </a>
            .
          </span>
        </label>
        {errors.consent !== undefined && (
          <p className="m-0 text-sm text-site-error">{errors.consent.message}</p>
        )}
      </div>
      {submitError !== '' && (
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
        {isSubmitting ? 'ENVIANDO...' : 'ENVIAR CANDIDATURA'}
      </button>
    </form>
  );
}
