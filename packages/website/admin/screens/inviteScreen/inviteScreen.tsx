'use client';

import { ChevronLeft } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState, useTransition } from 'react';

import { InviteResult } from './components/inviteResult/inviteResult';
import { PastedReview } from './components/pastedReview/pastedReview';
import { WelcomeCard } from './components/welcomeCard/welcomeCard';
import type { InviteScreenProps } from './types';

import { MAX_BATCH, reviewPastedEmails } from '@admin/lib/reviewPastedEmails';
import { inviteEmails } from '@admin/server/actions/inviteEmails';
import type { InviteOutcome } from '@admin/server/actions/types';

export function InviteScreen({ known }: InviteScreenProps) {
  const [text, setText] = useState('');
  const [outcome, setOutcome] = useState<InviteOutcome | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const knownInvites = useMemo(() => new Map(known), [known]);
  const review = reviewPastedEmails(text, knownInvites);
  const toSend = review.emails.filter(({ kind }) => kind === 'new' || kind === 'revoked').length;
  const blocked = review.tooMany ? `Cole no máximo ${MAX_BATCH} emails por vez.` : error;

  function confirm() {
    startTransition(async () => {
      const result = await inviteEmails({ text });
      if (result.ok) {
        setOutcome(result.data);
        setText('');
        setError(null);
      } else {
        setError(result.message ?? 'Não deu para convidar. Tente de novo.');
      }
    });
  }

  return (
    <main className="mx-auto flex max-w-[1160px] flex-col gap-6 px-4 py-8 md:px-8">
      <Link
        href="/admin/invites"
        className="inline-flex min-h-11 items-center gap-1.5 self-start text-sm text-admin-soft hover:text-white"
      >
        <ChevronLeft aria-hidden className="size-4" />
        Voltar aos convites
      </Link>
      <div className="flex flex-col gap-1.5">
        <h1 className="font-display text-[40px] font-bold uppercase leading-none tracking-wide">
          Convidar
        </h1>
        <p className="text-[15px] text-admin-muted">
          Cole um ou vários emails. Cada convidado recebe o email de boas-vindas assim que você
          confirmar.
        </p>
      </div>
      {outcome !== null && <InviteResult outcome={outcome} />}

      <div className="flex flex-wrap items-start gap-6">
        <section
          aria-labelledby="colar"
          className="flex min-w-0 flex-[999_1_560px] flex-col gap-3.5 rounded-xl border border-admin-line bg-admin-surface p-5"
        >
          <h2 id="colar" className="font-display text-[22px] font-semibold uppercase tracking-wide">
            Emails
          </h2>
          <label htmlFor="emails" className="text-sm text-admin-soft">
            Um por linha, ou separados por vírgula
          </label>
          <textarea
            id="emails"
            rows={7}
            value={text}
            onChange={(event) => {
              setText(event.target.value);
              setError(null);
            }}
            className="w-full resize-y rounded-lg border border-admin-field bg-admin-page px-3.5 py-3 text-[15px] leading-relaxed text-admin-ink"
          />
          <PastedReview review={review} />
        </section>
        <WelcomeCard toSend={toSend} blocked={blocked} pending={pending} onConfirm={confirm} />
      </div>
    </main>
  );
}
