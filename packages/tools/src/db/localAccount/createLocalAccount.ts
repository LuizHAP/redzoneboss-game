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

  const invited = await admin.invite(email.toLowerCase());
  if (invited.error !== null) {
    throw new Error(`Could not invite the local account ${email}: ${invited.error.message}`);
  }
  const { error } = await admin.createUser({ email, password, email_confirm: true });
  if (error !== null && error.code !== 'email_exists') {
    throw new Error(`Could not create the local account ${email}: ${error.message}`);
  }
  const madeAdmin = await admin.makeAdmin(email.toLowerCase());
  if (madeAdmin.error !== null) {
    throw new Error(
      `Could not make the local account ${email} an admin: ${madeAdmin.error.message}`
    );
  }
  return error === null ? 'created' : 'exists';
}
