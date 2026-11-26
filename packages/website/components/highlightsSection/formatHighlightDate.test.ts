import { afterEach, describe, expect, it, vi } from 'vitest';

const originalZone = process.env.TZ;

async function formatIn(zone: string, iso: string): Promise<string> {
  process.env.TZ = zone;
  vi.resetModules();
  const { formatHighlightDate } = await import('./formatHighlightDate');
  return formatHighlightDate(iso);
}

afterEach(() => {
  if (originalZone === undefined) delete process.env.TZ;
  else process.env.TZ = originalZone;
});

describe('formatHighlightDate', () => {
  it.each([
    ['2026-11-25T14:03:00Z', '25 nov 2026'],
    ['2026-09-03T10:00:00Z', '3 set 2026'],
  ])('writes %s as %s', async (iso, expected) => {
    expect(await formatIn('UTC', iso)).toBe(expected);
  });

  it.each(['Pacific/Kiritimati', 'Pacific/Pago_Pago'])(
    'keeps the UTC day when the process zone is %s',
    async (zone) => {
      expect(await formatIn(zone, '2026-11-25T23:30:00Z')).toBe('25 nov 2026');
      expect(await formatIn(zone, '2026-11-25T00:30:00Z')).toBe('25 nov 2026');
    }
  );

  it('does not read like the plain pt-BR format', async () => {
    expect(await formatIn('UTC', '2026-11-25T14:03:00Z')).not.toContain(' de ');
  });
});
