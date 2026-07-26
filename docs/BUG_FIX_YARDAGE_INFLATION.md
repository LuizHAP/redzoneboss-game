# Bug Fix: Yardage Inflation in Game Simulation

**Date:** 2026-01-19
**Issue:** Player statistics showing unrealistic yardage totals (685 passing yards, 239 receiving yards in single games)

## Root Cause

The simulation engine (`PlayGenerator.ts`) was generating excessive yardage on individual plays, leading to inflated game statistics.

### Problems Identified

1. **Base pass yardage too high**
   - Deep passes: 20-40 yards (could reach 60 with bonuses)
   - Medium passes: 8-18 yards (could reach 38 with bonuses)

2. **YAC (Yards After Catch) too generous**
   - Added 3-12 extra yards on 50% of completions

3. **Excessive bonus yardage**
   - Play action bonus: +0-3 yards
   - Blitz screen bonus: +3-10 yards
   - Big play bonus on runs: +5-15 yards
   - Draw play vs blitz: +2-6 yards

## Changes Made to `PlayGenerator.ts`

### 1. Base Pass Yardage Reduction

**Before:**

```typescript
case 'short': return this.rng.nextInt(3, 8);   // avg 5.5
case 'medium': return this.rng.nextInt(8, 18); // avg 13
case 'deep': return this.rng.nextInt(20, 40);  // avg 30
```

**After:**

```typescript
case 'short': return this.rng.nextInt(2, 7);   // avg 4.5
case 'medium': return this.rng.nextInt(10, 18); // avg 14
case 'deep': return this.rng.nextInt(22, 35);   // avg 28.5
```

### 2. Reduced Variance on Completions

**Before:**

```typescript
let yardsGained = baseYards + this.rng.nextInt(-3, 8);
```

**After:**

```typescript
let yardsGained = baseYards + this.rng.nextInt(-2, 4);
```

### 3. YAC Reduction

**Before:**

```typescript
if (this.rng.rollSuccess(yacChance * 0.5)) {
  yardsGained += this.rng.nextInt(3, 12);
}
```

**After:**

```typescript
if (this.rng.rollSuccess(yacChance * 0.4)) {
  yardsGained += this.rng.nextInt(2, 7);
}
```

### 4. Play Action Bonus

**Before:**

```typescript
result.yardsGained += this.rng.nextInt(0, 3);
```

**After:**

```typescript
result.yardsGained += this.rng.nextInt(0, 2);
```

### 5. Screen vs Blitz

**Before:**

```typescript
const blitzBonus = defense.type === 'blitz' ? this.rng.nextInt(3, 10) : 0;
const yardsGained = this.rng.nextInt(-2, 8) + blitzBonus;
```

**After:**

```typescript
const blitzBonus = defense.type === 'blitz' ? this.rng.nextInt(2, 6) : 0;
const yardsGained = this.rng.nextInt(-1, 6) + blitzBonus;
```

### 6. Draw vs Blitz

**Before:**

```typescript
result.yardsGained += this.rng.nextInt(2, 6);
```

**After:**

```typescript
result.yardsGained += this.rng.nextInt(2, 4);
```

### 7. Big Play Bonus on Runs

**Before:**

```typescript
yardsGained += this.rng.nextInt(5, 15);
```

**After:**

```typescript
yardsGained += this.rng.nextInt(4, 10);
```

## Expected Results

### NFL Realistic Averages

- **Passing:** 220-280 yards per game
- **Rushing:** 90-130 yards per game
- **Receiving Leader:** 80-120 yards per game
- **Top WR Season:** ~1,500 yards (16 games)

### Maximum Possible Now

- **Deep pass:** 35 + 4 + 7 = **46 yards** (down from 60)
- **Medium pass:** 18 + 4 + 7 = **29 yards** (down from 38)
- **Short pass:** 7 + 4 + 7 = **18 yards** (down from 23)

## Related Files

- `packages/backend/src/simulation/PlayGenerator.ts` - Main changes
- `packages/backend/src/services/backgroundGameSimulation.ts` - Already fixed in prior commit
- `packages/backend/src/simulation/RandomGenerator.ts` - Base calculation functions (no changes needed)

## Testing

Test by running a full game and checking:

1. QB passing yards should be 200-350 range (not 400-700)
2. Top receiver should have 60-120 yards (not 150-250)
3. Running backs should average 3.5-4.5 yards per carry
4. Deep passes should be rare (3-5% of attempts)

## Notes

- Background game simulation was also fixed in a separate commit to align with these changes
- OVR modifier service already provides realistic skill differentials, no changes needed there
- These changes bring the simulation closer to NFL averages while maintaining gameplay excitement
