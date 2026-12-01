import type { ReactNode } from 'react';

export interface AuthEmailProps {
  /** The line inbox lists show after the subject */
  preview: string;
  heading: string;
  paragraphs: ReactNode[];
  buttonLabel: string;
  /** Supabase fills it in when it sends the email */
  url: string;
  note: string;
  /** The email's language; the account emails are in Brazilian Portuguese */
  lang?: string;
  /** The line above the link spelled out, for when the button does not work */
  fallbackText?: string;
  /** Why the reader got this email, at the bottom */
  footer?: string;
}
