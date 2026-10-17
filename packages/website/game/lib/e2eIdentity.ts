/**
 * [E2E test-auth] The fixed identity Playwright signs in as when NEXT_PUBLIC_E2E_AUTH=1. Never
 * used in production.
 */
export const E2E_USER_ID = 'e2e00000-0000-4000-8000-000000000001';

/** Set by the browser while its mock session is on, so the server sees the same sign-in. */
export const E2E_SESSION_COOKIE = 'e2e-auth-session';
