import { describe, it, expect } from 'vitest';

import { makeAiTacticalDecision } from './makeAiTacticalDecision';

const ALL_OPTIONS = [{ id: 'go_for_it' }, { id: 'punt' }, { id: 'field_goal' }];
const NO_FIELD_GOAL_OPTIONS = [{ id: 'go_for_it' }, { id: 'punt' }];

describe('makeAiTacticalDecision', () => {
  it('kicks a field goal when in range and not desperate', () => {
    // Home team at their own 40 (60 yards to endzone -> not in range)... use a
    // yardLine that puts them in FG range: home at opponent's 30 (70 yard line).
    const decision = makeAiTacticalDecision(true, 70, 5, 14, 10, 2, 600, ALL_OPTIONS);
    expect(decision).toBe('field_goal');
  });

  it('goes for it instead of kicking when short yardage, behind, and late in the game', () => {
    const decision = makeAiTacticalDecision(true, 70, 2, 10, 14, 4, 120, ALL_OPTIONS);
    expect(decision).toBe('go_for_it');
  });

  it('goes for it on short yardage well inside opponent territory (< 30 yards to go)', () => {
    // Away team at their own 25 -> 25 yards to the endzone, tied game, field_goal not
    // offered at all (so the FG-range branch never applies).
    const decision = makeAiTacticalDecision(false, 25, 2, 7, 7, 2, 600, NO_FIELD_GOAL_OPTIONS);
    expect(decision).toBe('go_for_it');
  });

  it('punts on long yardage outside field goal range', () => {
    const decision = makeAiTacticalDecision(true, 40, 8, 10, 10, 1, 800, ALL_OPTIONS);
    expect(decision).toBe('punt');
  });

  it('falls back to a random available option when the chosen option is not offered', () => {
    // Short yardage, behind, late -> the decision tree wants 'go_for_it', but only
    // 'field_goal' is actually offered -> must fall back to the only available option.
    const fieldGoalOnly = [{ id: 'field_goal' }];
    const decision = makeAiTacticalDecision(true, 70, 2, 10, 14, 4, 100, fieldGoalOnly);
    expect(decision).toBe('field_goal');
  });

  it('never returns an option outside the available list', () => {
    const goForItOnly = [{ id: 'go_for_it' }];
    const decision = makeAiTacticalDecision(true, 40, 8, 10, 10, 1, 800, goForItOnly);
    expect(decision).toBe('go_for_it');
  });
});
