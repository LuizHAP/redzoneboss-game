import { describe, expect, it } from 'vitest';

import { parseCommitSubject } from './parseCommitSubject';

describe('parseCommitSubject', () => {
  it('takes the number from a (#123) suffix and removes it from the title', () => {
    expect(parseCommitSubject('feat(field): a thing (#123)', '')).toMatchObject({
      number: 123,
      title: 'feat(field): a thing',
    });
  });

  it('takes the number from a trailing "- #123"', () => {
    expect(parseCommitSubject('Fix something - #106', '')).toMatchObject({
      number: 106,
      title: 'Fix something',
    });
  });

  it('gives no number when the subject has none', () => {
    expect(parseCommitSubject('Fix the thing nobody numbered', '')).toEqual({
      number: undefined,
      title: 'Fix the thing nobody numbered',
      level: 'patch',
    });
  });

  it.each([
    'RED-110: Something (#9)',
    'feat(field): something (#9)',
    'feat: something',
    'feat!: not this one',
  ])('treats %j as at least minor', (subject) => {
    expect(['minor', 'major']).toContain(parseCommitSubject(subject, '').level);
  });

  it.each([
    'feature: a word that starts with feat',
    'fix(league): x (#1)',
    'chore: x',
    'test: x',
    'docs: x',
    'refactor: x',
    'perf: x',
    'No type at all',
  ])('treats %j as patch', (subject) => {
    expect(parseCommitSubject(subject, '').level).toBe('patch');
  });

  it.each(['feat!: x', 'fix(x)!: x', 'RED-12!: x'])('treats %j as major', (subject) => {
    expect(parseCommitSubject(subject, '').level).toBe('major');
  });

  it('treats BREAKING CHANGE in the body as major', () => {
    expect(parseCommitSubject('fix: x', 'BREAKING CHANGE: gone').level).toBe('major');
  });
});
