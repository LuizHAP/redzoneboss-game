import { PLAYER_NOTES_HEADING } from '../constants/releaseNotes';
import type { ReleaseSummary } from '../types/releaseNotes';

const DEPLOYED = /^- Deployed: (\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z)\s*$/;

function readDeployedAt(lines: string[]): string | undefined {
  const start = lines.findIndex((line) => line.trim() === '## Deploy');
  if (start === -1) return undefined;
  for (const line of lines.slice(start + 1)) {
    if (line.startsWith('## ')) return undefined;
    const match = DEPLOYED.exec(line);
    const deployed = match?.[1];
    if (deployed !== undefined) {
      return Number.isNaN(Date.parse(deployed)) ? undefined : deployed;
    }
  }
  return undefined;
}

function readItems(lines: string[]): string[] {
  const start = lines.findIndex((line) => line.trim() === `## ${PLAYER_NOTES_HEADING}`);
  if (start === -1) return [];
  const items: string[] = [];
  for (const line of lines.slice(start + 1)) {
    if (line.startsWith('## ')) break;
    if (line.startsWith('- ') && line.slice(2).trim() !== '') items.push(line.slice(2).trim());
  }
  return items;
}

export function parseReleaseBody(
  body: string
): Pick<ReleaseSummary, 'deployedAt' | 'items'> | undefined {
  const lines = body.split(/\r?\n/);
  const deployedAt = readDeployedAt(lines);
  const items = readItems(lines);
  if (deployedAt === undefined || items.length === 0) return undefined;
  return { deployedAt, items };
}
