import { describe, expect, it } from 'vitest';

import { cleanIdeaText, ideaTextLength } from './ideaText';

describe('cleanIdeaText', () => {
  it('trims the ends', () => {
    expect(cleanIdeaText('  um título  ')).toBe('um título');
  });

  it('turns CRLF into a newline', () => {
    expect(cleanIdeaText('a\r\nb')).toBe('a\nb');
  });

  it('removes NUL and other control characters but keeps the newline', () => {
    expect(cleanIdeaText('a\u0000b\u0007c\nd')).toBe('abc\nd');
  });

  it('keeps HTML and links as typed', () => {
    const text = '<b>oi</b> https://exemplo.com';
    expect(cleanIdeaText(text)).toBe(text);
  });
});

describe('ideaTextLength', () => {
  it('counts an emoji as one character, as char_length does', () => {
    expect(ideaTextLength('a😀')).toBe(2);
  });
});
