import { afterEach, vi } from 'vitest';

import { forgetServerEventsForTest } from './testAnalytics';
import { reopenDemoForTest } from './testDemoFlag';
import { reopenGameForTest } from './testGameFlag';
import { signOutForTest } from './testSession';
import { forgetDemoLimits } from '../demo/demoLimits';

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
  '@/lib/demoAvailability',
  async () => (await import('./testDemoFlag')).testDemoAvailabilityModule
);
vi.mock(
  '@game/server/analytics/captureServerEvent',
  async () => (await import('./testAnalytics')).testAnalyticsModule
);
vi.mock(
  '@game/server/db/database',
  async () => (await import('./serverTestDatabase')).serverTestDatabaseModule
);

afterEach(() => {
  signOutForTest();
  reopenGameForTest();
  reopenDemoForTest();
  forgetDemoLimits();
  forgetServerEventsForTest();
  vi.clearAllMocks();
});
