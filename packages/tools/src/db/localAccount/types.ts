export interface NewLocalAccount {
  email: string;
  password: string;
  email_confirm: boolean;
}

export interface LocalAccountAdmin {
  /** Puts the email on the game's invite list, which a sign-up needs while the game is closed */
  invite(email: string): Promise<{ error: { message: string } | null }>;
  createUser(
    account: NewLocalAccount
  ): Promise<{ error: { code?: string | undefined; message: string } | null }>;
  /** Puts the account on the admin list, so /admin opens for it */
  makeAdmin(email: string): Promise<{ error: { message: string } | null }>;
}

export type LocalAccountSettings = Record<string, string | undefined>;

export type LocalAccountOutcome = 'created' | 'exists' | 'skipped';
