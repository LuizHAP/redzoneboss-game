// The users table enforces these in every environment (constraints username_format and
// username_length, which came from the real project).
const MIN_LENGTH = 3;
const MAX_LENGTH = 20;
const VALID_USERNAME = /^[a-zA-Z0-9_]{3,20}$/;

export const USERNAME_RULE = 'A username has 3 to 20 letters, digits or underscores';

export function isValidUsername(username: string): boolean {
  return VALID_USERNAME.test(username);
}

export function toUsername(candidate: string): string {
  const cleaned = candidate.replace(/[^a-zA-Z0-9_]/g, '_').slice(0, MAX_LENGTH);
  return cleaned.length >= MIN_LENGTH ? cleaned : `user_${cleaned}`;
}

export function withSuffix(username: string, suffix: string): string {
  return `${username.slice(0, MAX_LENGTH - suffix.length - 1)}_${suffix}`;
}
