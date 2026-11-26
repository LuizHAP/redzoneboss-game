import { HOME_HIGHLIGHTS_HEADING, HOME_HIGHLIGHT_SEPARATOR } from '../constants/homeHighlights';
import type { HomeHighlight } from '../types/releaseNotes';

export function parseHomeHighlights(body: string): HomeHighlight[] {
  const lines = body.split(/\r?\n/);
  const start = lines.findIndex((line) => line.trim() === `## ${HOME_HIGHLIGHTS_HEADING}`);
  if (start === -1) return [];
  const highlights: HomeHighlight[] = [];
  for (const line of lines.slice(start + 1)) {
    if (line.startsWith('## ')) break;
    if (!line.startsWith('- ')) continue;
    const text = line.slice(2).trim();
    const at = text.indexOf(HOME_HIGHLIGHT_SEPARATOR);
    if (at === -1) continue;
    const headline = text.slice(0, at).trim();
    const sentence = text.slice(at + HOME_HIGHLIGHT_SEPARATOR.length).trim();
    highlights.push({ headline, sentence });
  }
  return highlights;
}
