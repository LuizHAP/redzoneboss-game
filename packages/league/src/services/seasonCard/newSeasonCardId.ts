import { randomBytes } from 'node:crypto';

// 128 random bits, derived from nothing, URL-safe in 22 characters.
export function newSeasonCardId(): string {
  return randomBytes(16).toString('base64url');
}
