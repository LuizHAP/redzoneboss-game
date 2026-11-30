import { describe, expect, it } from 'vitest';

import { irMoveBlockedBy } from './irRules';
import type { OpenInjury } from '../../repositories/injury/types';

const injury = (overrides: Partial<OpenInjury> = {}): OpenInjury => ({
  id: 'i',
  playerId: 'p',
  name: 'knee',
  weeksLeft: 6,
  seasonEnding: false,
  returnWeek: 12,
  irWeek: null,
  irWeeksLeft: null,
  canActivate: false,
  activateBlockedBy: '6 weeks left on the injury',
  ...overrides,
});

describe('irMoveBlockedBy', () => {
  it('refuses to place a healthy player on injured reserve', () => {
    expect(irMoveBlockedBy('active', 'injured_reserve', null)).toBe(
      'Only an injured player can be placed on injured reserve.'
    );
  });

  it('places a player with an open injury, a season-ending one included', () => {
    expect(irMoveBlockedBy('active', 'injured_reserve', injury())).toBeNull();
    expect(
      irMoveBlockedBy('inactive', 'injured_reserve', injury({ weeksLeft: 0, seasonEnding: true }))
    ).toBeNull();
  });

  it('lets a player already on injured reserve with no injury row leave as before', () => {
    expect(irMoveBlockedBy('injured_reserve', 'active', null)).toBeNull();
  });

  it('keeps a player on injured reserve while the injury is open, with the weeks left', () => {
    expect(
      irMoveBlockedBy(
        'injured_reserve',
        'active',
        injury({ weeksLeft: 3, activateBlockedBy: '3 weeks left on the injury' })
      )
    ).toBe("Can't activate yet: 3 weeks left on the injury.");
  });

  it('keeps a healed player on injured reserve until four weeks have passed', () => {
    const healed = injury({
      weeksLeft: 0,
      irWeek: 5,
      irWeeksLeft: 2,
      activateBlockedBy: '2 more weeks on IR',
    });

    expect(irMoveBlockedBy('injured_reserve', 'practice_squad', healed)).toBe(
      "Can't activate yet: 2 more weeks on IR."
    );
    expect(
      irMoveBlockedBy(
        'injured_reserve',
        'active',
        injury({ weeksLeft: 0, activateBlockedBy: null })
      )
    ).toBeNull();
  });

  it('does not stop a player on injured reserve from being cut', () => {
    expect(irMoveBlockedBy('injured_reserve', 'free_agent', injury())).toBeNull();
  });
});
