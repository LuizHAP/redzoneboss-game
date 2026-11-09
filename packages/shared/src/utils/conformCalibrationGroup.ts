const LIMIT = 1000;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** A table keyed by whole numbers, like the two-point rates by lead */
const isNumberKeyed = (value: Record<string, unknown>): boolean => {
  const keys = Object.keys(value);
  return keys.length > 0 && keys.every((key) => /^-?\d+$/.test(key));
};

/**
 * Reads one stored group against the default it replaces: the same shape, every number finite, a
 * number that is a probability today still between 0 and 1, and every other number within
 * +-1000. Returns the group, or throws naming the path of the first thing wrong.
 */
export function conformCalibrationGroup<T>(shape: T, stored: unknown, path = 'values'): T {
  if (typeof shape === 'number') {
    if (typeof stored !== 'number' || !Number.isFinite(stored))
      throw new Error(`${path}: not a number`);
    const probability = shape >= 0 && shape <= 1;
    if (probability && (stored < 0 || stored > 1))
      throw new Error(`${path}: ${stored} is not between 0 and 1`);
    if (Math.abs(stored) > LIMIT) throw new Error(`${path}: ${stored} is out of range`);
    return stored as T;
  }
  if (typeof shape === 'boolean') {
    if (typeof stored !== 'boolean') throw new Error(`${path}: not a boolean`);
    return stored as T;
  }
  if (Array.isArray(shape)) {
    if (!Array.isArray(stored) || stored.length !== shape.length) {
      throw new Error(`${path}: expected ${shape.length} items`);
    }
    return shape.map((item, index) =>
      conformCalibrationGroup(item, stored[index], `${path}[${index}]`)
    ) as T;
  }
  if (isRecord(shape)) {
    if (!isRecord(stored)) throw new Error(`${path}: not an object`);
    if (isNumberKeyed(shape)) {
      const sample = Object.values(shape)[0];
      const keys = Object.keys(stored);
      if (!keys.every((key) => /^-?\d+$/.test(key)))
        throw new Error(`${path}: a key is not a whole number`);
      return Object.fromEntries(
        keys.map((key) => [key, conformCalibrationGroup(sample, stored[key], `${path}.${key}`)])
      ) as T;
    }
    const keys = Object.keys(shape);
    if (Object.keys(stored).length !== keys.length)
      throw new Error(`${path}: expected keys ${keys.join(', ')}`);
    return Object.fromEntries(
      keys.map((key) => [
        key,
        conformCalibrationGroup(
          (shape as Record<string, unknown>)[key],
          stored[key],
          `${path}.${key}`
        ),
      ])
    ) as T;
  }
  throw new Error(`${path}: unsupported shape`);
}
