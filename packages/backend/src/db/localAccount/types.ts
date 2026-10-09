export interface NewLocalAccount {
  email: string;
  password: string;
  email_confirm: boolean;
}

export interface LocalAccountAdmin {
  createUser(
    account: NewLocalAccount
  ): Promise<{ error: { code?: string | undefined; message: string } | null }>;
}

export type LocalAccountSettings = Record<string, string | undefined>;

export type LocalAccountOutcome = 'created' | 'exists' | 'skipped';
