import type { KnownInvites, PastedEmailKind, PastedReview } from './types';

// One batch is one call to the email service's batch sending, which takes 100 emails.
export const MAX_BATCH = 100;

const SEPARATORS = /[\s,;]+/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function kindOf(email: string, known: KnownInvites): PastedEmailKind {
  if (!EMAIL.test(email)) return 'invalid';
  const invite = known.get(email);
  if (invite === 'active') return 'invited';
  return invite === 'revoked' ? 'revoked' : 'new';
}

/** Splits pasted text into distinct lowercased emails and says what confirming does with each. */
export function reviewPastedEmails(text: string, known: KnownInvites): PastedReview {
  const distinct = [
    ...new Set(
      text
        .split(SEPARATORS)
        .map((entry) => entry.trim().toLowerCase())
        .filter((entry) => entry !== '')
    ),
  ];
  return {
    emails: distinct.map((email) => ({ email, kind: kindOf(email, known) })),
    tooMany: distinct.length > MAX_BATCH,
  };
}
