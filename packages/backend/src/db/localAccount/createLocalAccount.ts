import type { LocalAccountAdmin, LocalAccountOutcome, LocalAccountSettings } from './types';

export async function createLocalAccount(
  admin: LocalAccountAdmin,
  settings: LocalAccountSettings
): Promise<LocalAccountOutcome> {
  const email = settings.LOCAL_ACCOUNT_EMAIL;
  const password = settings.LOCAL_ACCOUNT_PASSWORD;
  if (email === undefined || email === '' || password === undefined || password === '') {
    return 'skipped';
  }

  const { error } = await admin.createUser({ email, password, email_confirm: true });
  if (error === null) return 'created';
  if (error.code === 'email_exists') return 'exists';
  throw new Error(`Could not create the local account ${email}: ${error.message}`);
}
