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
}
