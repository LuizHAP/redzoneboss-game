import type { ReactElement } from 'react';

import { AuthEmail } from './authEmail/authEmail';

/** One of Supabase's account emails: the template it fills in, and its subject. */
export interface AuthEmailTemplate {
  /** The file name in supabase/templates, the template's name in supabase/config.toml */
  name: 'confirmation' | 'recovery' | 'email_change' | 'invite';
  subject: string;
  email: ReactElement;
}

// Supabase fills these in when it sends the email (Go templates)
const LINK = '{{ .ConfirmationURL }}';
const strong = (value: string) => <strong style={{ color: '#ffffff' }}>{value}</strong>;

export const AUTH_EMAILS: AuthEmailTemplate[] = [
  {
    name: 'confirmation',
    subject: 'Confirm your Redzone Boss account',
    email: (
      <AuthEmail
        preview="One click and your first season starts."
        heading="Confirm your email"
        paragraphs={[
          "You're one step from your first season. Confirm this email to finish creating your Redzone Boss account.",
        ]}
        buttonLabel="Confirm email"
        url={LINK}
        note="If you didn't create an account, ignore this email."
      />
    ),
  },
  {
    name: 'recovery',
    subject: 'Reset your Redzone Boss password',
    email: (
      <AuthEmail
        preview="Choose a new password and get back to the sideline."
        heading="Reset your password"
        paragraphs={[
          <>We got a request to reset the password for {strong('{{ .Email }}')}.</>,
          'Choose a new one and get back to the sideline.',
        ]}
        buttonLabel="Choose a new password"
        url={LINK}
        note="The link works once and expires in 1 hour. If you didn't ask for it, ignore this email: your password stays the same."
      />
    ),
  },
  {
    name: 'email_change',
    subject: 'Confirm your new email',
    email: (
      <AuthEmail
        preview="Confirm the new email for your Redzone Boss account."
        heading="Confirm your new email"
        paragraphs={[
          <>
            Confirm that {strong('{{ .NewEmail }}')} is the new email for your Redzone Boss account,
            which used {strong('{{ .Email }}')} until now.
          </>,
        ]}
        buttonLabel="Confirm new email"
        url={LINK}
        note="If you didn't ask for this change, ignore this email and your account keeps its current email."
      />
    ),
  },
  {
    name: 'invite',
    subject: "You're invited to Redzone Boss",
    email: (
      <AuthEmail
        preview="Your franchise is waiting for its head coach."
        heading="Your franchise is waiting"
        paragraphs={[
          "You're invited to coach in Redzone Boss, the football franchise manager: pick a team, call the big 4th downs and take it through the season.",
          'Accept the invite to create your account.',
        ]}
        buttonLabel="Accept invite"
        url={LINK}
        note="If you weren't expecting this invite, ignore this email."
      />
    ),
  },
];
