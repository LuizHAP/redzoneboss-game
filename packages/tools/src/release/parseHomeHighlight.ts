import {
  HOME_HIGHLIGHT_HEADLINE_MAX,
  HOME_HIGHLIGHT_SENTENCE_MAX,
  HOME_HIGHLIGHT_SEPARATOR,
} from '@endzone/shared/constants/homeHighlights';

import { readHeaderLines } from './readHeaderLines';
import type { SpecHighlightResult } from './types';

const LABEL = /^\*\*Home highlight\*\*:(.*)$/i;

const length = (text: string) => Array.from(text).length;

export function parseHomeHighlight(text: string): SpecHighlightResult {
  const rest = readHeaderLines(text)
    .map((line) => LABEL.exec(line)?.[1])
    .find((found) => found !== undefined);
  if (rest === undefined) return { kind: 'none' };
  const trimmed = rest.trim();
  if (trimmed === '') return { kind: 'invalid', reason: 'the line is empty' };
  const padded = ` ${trimmed} `;
  const at = padded.indexOf(HOME_HIGHLIGHT_SEPARATOR);
  if (at === -1) {
    return { kind: 'invalid', reason: 'no " — " between the headline and the sentence' };
  }
  const headline = padded.slice(0, at).trim();
  const sentence = padded.slice(at + HOME_HIGHLIGHT_SEPARATOR.length).trim();
  if (headline === '') return { kind: 'invalid', reason: 'the headline is empty' };
  if (sentence === '') return { kind: 'invalid', reason: 'the sentence is empty' };
  if (length(headline) > HOME_HIGHLIGHT_HEADLINE_MAX) {
    return {
      kind: 'invalid',
      reason: `the headline has ${length(headline)} characters, the limit is ${HOME_HIGHLIGHT_HEADLINE_MAX}`,
    };
  }
  if (length(sentence) > HOME_HIGHLIGHT_SENTENCE_MAX) {
    return {
      kind: 'invalid',
      reason: `the sentence has ${length(sentence)} characters, the limit is ${HOME_HIGHLIGHT_SENTENCE_MAX}`,
    };
  }
  return { kind: 'highlight', highlight: { headline, sentence } };
}
