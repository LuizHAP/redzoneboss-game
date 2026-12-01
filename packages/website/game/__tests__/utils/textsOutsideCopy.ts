import { getAccountCopy } from '@game/lib/accountCopy/getAccountCopy';

const ALLOWED = ['Redzone Boss', 'Google', 'Apple', 'Discord'];
const ATTRIBUTES = ['placeholder', 'aria-label', 'alt', 'title'];

function flatten(value: unknown): string[] {
  if (typeof value === 'string') return [value];
  return typeof value === 'object' && value !== null ? Object.values(value).flatMap(flatten) : [];
}

const KNOWN = new Set([...flatten(getAccountCopy()), ...ALLOWED]);

// Every word a visitor can read or hear on an account screen must come from the dictionary.
export function textsOutsideCopy(container: HTMLElement): string[] {
  const found: string[] = [];
  const walker = container.ownerDocument.createTreeWalker(container, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
    const text = node.textContent?.trim() ?? '';
    if (text !== '') found.push(text);
  }
  for (const element of container.querySelectorAll('*')) {
    for (const attribute of ATTRIBUTES) {
      const value = element.getAttribute(attribute)?.trim();
      if (value !== undefined && value !== '') found.push(value);
    }
  }
  return found.filter((text) => !KNOWN.has(text));
}
