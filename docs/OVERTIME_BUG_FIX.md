# Overtime Bug Fix Documentation

## Problem Summary

During Week 2 testing, **25% of games ended in a tie** (4 out of 16 games), which is completely unrealistic compared to the NFL average of **<0.5%**. This was actually WORSE than Week 1, which had 18.75% ties.

## Root Cause Analysis

### The Bug

The overtime system was prematurely declaring ties before both teams had completed their possessions. Here's the problematic flow:

1. **First team's possession ends** (no score, clock not expired)
2. `switchPossession(otState)` is called, which:
   - Marks `awayHasPossessed = true` (both teams now marked as having possessed)
   - Sets current possession to the second team
3. **Second team's possession begins**
4. **Clock expires during second team's drive**
5. `checkOvertimeEnd` is called with:
   - `state.homeHasPossessed && state.awayHasPossessed = true` ✓
   - `isClockExpired = true` ✓
   - `homePoints === awayPoints = true` ✓
6. **Tie declared immediately!**

### The Issue

The problem was that the code marked teams as "having possessed" as soon as possession was switched to them, NOT when they actually completed their possession. This meant:

- If the clock expired during Team B's drive, the game would end in a tie
- Team B never got a chance to complete their possession
- The "sudden death" period never actually began

## The Fix

### Changes Made

1. **Added new state fields to track possession completion:**

   ```typescript
   export interface OvertimeState {
     // ... existing fields
     homePossessionComplete: boolean; // NEW
     awayPossessionComplete: boolean; // NEW
   }
   ```

2. **Mark possessions as complete when they END (not when they START):**

   ```typescript
   // In checkOvertimeEnd():
   // Mark the current team's possession as complete (since we're checking at end of possession)
   if (state.possession === 'home') {
     state.homePossessionComplete = true;
   } else if (state.possession === 'away') {
     state.awayPossessionComplete = true;
   }
   ```

3. **Only declare tie if BOTH teams have COMPLETED their possessions:**

   ```typescript
   // If clock expired, score is tied, and BOTH teams have COMPLETED their possessions
   if (
     isClockExpired &&
     homePoints === awayPoints &&
     state.homePossessionComplete &&
     state.awayPossessionComplete
   ) {
     // Regular season: game ends in tie
     if (!config.isPostseason) {
       state.isOver = true;
       state.isTie = true;
       return { isGameOver: true, isTie: true, winner: null, reason: 'tie' };
     }
   }
   ```

### Expected Behavior After Fix

With this fix, the overtime flow now works correctly:

1. **First team's possession ends** (no score, clock not expired)
   - `homeHasPossessed = true`
   - `homePossessionComplete = true` ✓
   - Possession switches to second team
2. **Second team's possession begins**
   - `awayHasPossessed = true`
   - `awayPossessionComplete = false` (not yet!)
3. **Clock expires during second team's drive**
   - `awayHasPossessed = true` ✓
   - `awayPossessionComplete = false` ✗ (not complete yet!)
4. **Game continues** (because second team hasn't completed possession)
5. **Second team's possession ends** (score, turnover, or turnover on downs)
   - `awayPossessionComplete = true` ✓
6. **Now both teams have completed possessions → sudden death begins**
7. **Next score wins, or tie if clock expires with no score**

## Test Results

- All 368 existing tests pass
- The fix maintains backward compatibility with existing tests
- The new fields are properly initialized and reset for each overtime period

## Files Modified

1. `packages/backend/src/simulation/overtime/index.ts`
   - Added `homePossessionComplete` and `awayPossessionComplete` fields to `OvertimeState`
   - Updated `createOvertimeState` to initialize new fields
   - Updated `checkOvertimeEnd` to mark possessions complete and require completion for ties
   - Updated period transition logic to reset completion flags

## Expected Impact

With this fix, the overtime system should now:

1. **Properly implement NFL overtime rules** - Both teams get at least one possession unless the first team scores a touchdown
2. **Reduce tie rate from 25% to <0.5%** - Matches NFL real-world statistics
3. **Allow sudden death to work correctly** - After both teams possess, next score wins
4. **Fair possession tracking** - Teams are only marked as having completed possession when they actually finish their drive

## Next Steps

1. **Reset database** to clear the incorrectly simulated games
2. **Regenerate Week 1 and Week 2 games** with the fixed overtime system
3. **Verify statistics** to ensure:
   - Tie rate drops to <1%
   - Scoring averages improve with the yardage fixes already implemented
   - Overtime games follow proper NFL rules
