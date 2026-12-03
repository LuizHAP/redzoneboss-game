// The offseason, the draft and the market seed their draws from career, season and draft ids, so a
// test that mocks uuid's v4 with this generator can replay a whole career from one seed.
let state = 1;

function hash(text: string): number {
  let value = 0x811c9dc5;
  for (const char of text) value = Math.imul(value ^ char.charCodeAt(0), 0x01000193) >>> 0;
  return value;
}

function nextFraction(): number {
  state = (state + 0x6d2b79f5) >>> 0;
  let t = state;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function hexDigit(range = 16, offset = 0): string {
  return (Math.floor(nextFraction() * range) + offset).toString(16);
}

export const seededUuidForTest = {
  reseed(seed: string): void {
    state = hash(seed);
  },
  v4(): string {
    const digits = Array.from({ length: 32 }, () => hexDigit());
    digits[12] = '4';
    digits[16] = hexDigit(4, 8);
    const text = digits.join('');
    return `${text.slice(0, 8)}-${text.slice(8, 12)}-${text.slice(12, 16)}-${text.slice(16, 20)}-${text.slice(20)}`;
  },
};
