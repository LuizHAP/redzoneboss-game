import { describe, expect, it } from 'vitest';

import { MAX_BATCH, reviewPastedEmails } from './reviewPastedEmails';

const known = new Map([
  ['coach.alpha@example.com', 'active' as const],
  ['coach.gone@example.com', 'revoked' as const],
]);

describe('reviewing pasted emails', () => {
  it('splits on lines, commas, semicolons and spaces, lowercased and counted once', () => {
    const review = reviewPastedEmails(
      'Coach.Golf@Example.com\ncoach.hotel@example.com, coach.golf@example.com;  coach.india@example.com',
      known
    );

    expect(review).toEqual({
      emails: [
        { email: 'coach.golf@example.com', kind: 'new' },
        { email: 'coach.hotel@example.com', kind: 'new' },
        { email: 'coach.india@example.com', kind: 'new' },
      ],
      tooMany: false,
    });
  });

  it('marks the already invited, the revoked to restore and the invalid', () => {
    const review = reviewPastedEmails(
      'COACH.ALPHA@example.com coach.gone@example.com coach.juliet@example nope @x.co a@b.c',
      known
    );

    expect(review.emails).toEqual([
      { email: 'coach.alpha@example.com', kind: 'invited' },
      { email: 'coach.gone@example.com', kind: 'revoked' },
      { email: 'coach.juliet@example', kind: 'invalid' },
      { email: 'nope', kind: 'invalid' },
      { email: '@x.co', kind: 'invalid' },
      { email: 'a@b.c', kind: 'new' },
    ]);
  });

  it('says when a paste has more distinct emails than one batch', () => {
    const emails = (count: number) =>
      Array.from({ length: count }, (_, i) => `coach${i}@example.com`).join('\n');

    expect(reviewPastedEmails(emails(MAX_BATCH), known).tooMany).toBe(false);
    expect(reviewPastedEmails(emails(MAX_BATCH + 1), known).tooMany).toBe(true);
  });

  it('finds nothing in blank text', () => {
    expect(reviewPastedEmails(' \n, ;', known)).toEqual({ emails: [], tooMany: false });
  });
});
