// Supabase Auth answers any refusal from the database this way; the only one sign-up meets is
// the invite check on auth.users.
const DATABASE_REFUSAL = 'Database error saving new user';

export const NO_INVITE_TEXT =
  'This email has no invite to Redzone Boss yet. Sign up with the email your invite was sent to.';

export function signUpErrorText(message: string): string {
  return message === DATABASE_REFUSAL ? NO_INVITE_TEXT : message;
}
