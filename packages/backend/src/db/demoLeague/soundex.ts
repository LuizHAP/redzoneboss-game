const GROUPS = ['bfpv', 'cgjkqsxz', 'dt', 'l', 'mn', 'r'];
const CODES = new Map(
  GROUPS.flatMap((letters, index) =>
    [...letters].map((letter): [string, string] => [letter, String(index + 1)])
  )
);

export function soundex(word: string): string {
  const letters = word.toLowerCase().replace(/[^a-z]/g, '');
  const first = letters.charAt(0);
  if (first === '') return '';

  let code = first.toUpperCase();
  let previous = CODES.get(first) ?? '';
  for (const letter of letters.slice(1)) {
    const digit = CODES.get(letter);
    if (digit !== undefined) {
      if (digit !== previous) code += digit;
      previous = digit;
    } else if (letter !== 'h' && letter !== 'w') {
      previous = '';
    }
  }
  return code.slice(0, 4).padEnd(4, '0');
}

export function nameSoundKey(normalizedName: string): string {
  const words = normalizedName.split(' ');
  return `${soundex(words[0] ?? '')} ${soundex(words[words.length - 1] ?? '')}`;
}
