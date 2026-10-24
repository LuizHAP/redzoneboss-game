/** One welcome email to send: its welcome_emails row and the address. */
export interface WelcomeSend {
  id: string;
  email: string;
}

/** What the email service answered for one send. */
export interface SendOutcome {
  id: string;
  providerId: string | null;
  error: string | null;
}
