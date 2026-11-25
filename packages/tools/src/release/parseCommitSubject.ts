import type { BumpLevel } from './types';

const TRAILING_NUMBER = /(?:\s*\(#(\d+)\)|\s+-\s+#(\d+))\s*$/;
const MAJOR_SUBJECT = /^[\w-]+(\([^)]*\))?!:/;
const MINOR_SUBJECT = /^(feat[(:!]|RED-\d+:)/;

export function parseCommitSubject(
  subject: string,
  body: string
): { number: number | undefined; title: string; level: BumpLevel } {
  const match = TRAILING_NUMBER.exec(subject);
  const number = match === null ? undefined : Number(match[1] ?? match[2]);
  const title = match === null ? subject : subject.slice(0, match.index);
  return { number, title, level: levelOf(subject, body) };
}

function levelOf(subject: string, body: string): BumpLevel {
  if (MAJOR_SUBJECT.test(subject) || /BREAKING CHANGE/.test(`${subject}\n${body}`)) return 'major';
  return MINOR_SUBJECT.test(subject) ? 'minor' : 'patch';
}
