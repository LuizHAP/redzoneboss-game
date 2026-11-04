/**
 * Shared E2E helpers.
 *
 * The app runs with NEXT_PUBLIC_E2E_AUTH=1 (see playwright.config.ts), so the login
 * form accepts any credentials and logs in a fixed test user whose id matches
 * E2E_USER_ID below. That lets us also seed user-scoped state (the selected
 * franchise) directly through the backend API for deterministic setup.
 */
import { expect, type Page, type APIRequestContext } from '@playwright/test';

/** Must match E2E_USER_ID in packages/website/game/lib/auth.tsx. */
export const E2E_USER_ID = 'e2e00000-0000-4000-8000-000000000001';

export const API_BASE = 'http://localhost:3001/api';

/** Logs in through the real login UI (mock auth accepts any credentials). */
export async function login(page: Page): Promise<void> {
  await page.goto('/play/login');
  await page.getByTestId('login-email').fill('e2e@test.local');
  await page.getByTestId('login-password').fill('e2e-password');
  await page.getByTestId('login-submit').click();
  // The app redirects away from /login on success (to /play/dashboard or /play/franchise).
  await expect(page).not.toHaveURL(/\/login/);
}

/** Ensures the backend user exists and returns a valid team id to select. */
export async function ensureUserAndGetTeamId(request: APIRequestContext): Promise<string> {
  await request.post(`${API_BASE}/users/sync`, {
    data: { supabaseUserId: E2E_USER_ID },
  });

  const res = await request.get(`${API_BASE}/franchises`);
  expect(res.ok()).toBeTruthy();
  const body = await res.json();
  // Shape: { success, data: { franchises: [...] } }
  const list: Array<{ id: string }> = Array.isArray(body)
    ? body
    : (body?.data?.franchises ?? body?.data ?? body?.franchises ?? []);
  expect(list.length).toBeGreaterThan(0);
  return list[0].id;
}

/** Seeds the test user's selected franchise via the API (deterministic setup). */
export async function setUserTeam(request: APIRequestContext, teamId: string): Promise<void> {
  const post = await request.post(`${API_BASE}/users/${E2E_USER_ID}/team`, {
    data: { teamId },
  });
  if (!post.ok()) {
    // Already set — update instead.
    const put = await request.put(`${API_BASE}/users/${E2E_USER_ID}/team`, {
      data: { teamId },
    });
    expect(put.ok()).toBeTruthy();
  }
}

/** Removes the test user's selected franchise (tests share one backend user). */
export async function clearUserTeam(request: APIRequestContext): Promise<void> {
  await request.post(`${API_BASE}/users/sync`, { data: { supabaseUserId: E2E_USER_ID } });
  await request.delete(`${API_BASE}/users/${E2E_USER_ID}/team`);
}

/** Defensive: pulls an array out of the various API envelope shapes. */
function unwrapArray(body: unknown, ...keys: string[]): unknown[] {
  if (Array.isArray(body)) return body;
  const b = body as Record<string, unknown>;
  const data = (b?.data ?? b) as Record<string, unknown>;
  for (const k of keys) {
    const v = (data?.[k] ?? b?.[k]) as unknown;
    if (Array.isArray(v)) return v;
  }
  return [];
}

/**
 * Finds a playable game id, creating a season + schedule if the DB has none.
 * Returns null only if a game truly cannot be produced.
 */
export async function findOrCreateGameId(request: APIRequestContext): Promise<string | null> {
  const readWeek1 = async (): Promise<string | null> => {
    const res = await request.get(`${API_BASE}/schedule/week/1`);
    if (!res.ok()) return null;
    const games = unwrapArray(await res.json(), 'games', 'schedule');
    const first = games[0] as { id?: string } | undefined;
    return first?.id ?? null;
  };

  let id = await readWeek1();
  if (id !== null && id !== '') return id;

  // No games yet — ensure a season exists, then generate the schedule.
  await request.post(`${API_BASE}/schedule/season`, {
    data: { name: 'E2E Season', year: 2025 },
  });
  await request.post(`${API_BASE}/schedule/generate`, { data: {} });
  return readWeek1();
}

/** Full setup: backend user + selected team, then logged-in in the browser. */
export async function loginWithTeam(page: Page, request: APIRequestContext): Promise<string> {
  const teamId = await ensureUserAndGetTeamId(request);
  await setUserTeam(request, teamId);
  await login(page);
  return teamId;
}
