import { afterEach, vi } from 'vitest';

import { reopenGameForTest } from './testGameFlag';
import { signOutForTest } from './testSession';

vi.mock('next/cache', () => ({ refresh: vi.fn(), revalidatePath: vi.fn() }));
vi.mock(
  '@/lib/supabase/server',
  async () => (await import('./testSession')).testSupabaseServerModule
);
vi.mock(
  '@/lib/gameAvailability',
  async () => (await import('./testGameFlag')).testGameAvailabilityModule
);
vi.mock(
  '@game/server/db/database',
  async () => (await import('./serverTestDatabase')).serverTestDatabaseModule
);

afterEach(() => {
  signOutForTest();
  reopenGameForTest();
  vi.clearAllMocks();
});
