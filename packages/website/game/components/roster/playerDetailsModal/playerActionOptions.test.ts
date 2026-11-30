import { describe, expect, it } from 'vitest';

import { playerActionOptions } from './playerActionOptions';

const labels = (status: Parameters<typeof playerActionOptions>[0], injured = false) =>
  playerActionOptions(status, injured ? { weeksLeft: 5, seasonEnding: false } : undefined).map(
    (option) => option.label
  );

describe('playerActionOptions', () => {
  it.each(['active', 'inactive'] as const)('offers a healthy %s player no IR', (status) => {
    expect(labels(status)).not.toContain('Place on IR');
  });

  it.each(['active', 'inactive'] as const)('offers a hurt %s player IR', (status) => {
    expect(labels(status, true)).toContain('Place on IR');
  });

  it('says how long the injury has left', () => {
    const ir = playerActionOptions('active', { weeksLeft: 5, seasonEnding: false }).find(
      (option) => option.action === 'injured_reserve'
    );
    const one = playerActionOptions('active', { weeksLeft: 1, seasonEnding: false }).find(
      (option) => option.action === 'injured_reserve'
    );

    expect(ir?.description).toBe('Injured for 5 more weeks: Place on IR is available.');
    expect(one?.description).toBe('Injured for 1 more week: Place on IR is available.');
  });

  it('leaves the options of a player on IR as they were', () => {
    expect(labels('injured_reserve')).toContain('Activate');
  });
});
