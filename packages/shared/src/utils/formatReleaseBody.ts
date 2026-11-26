import { HOME_HIGHLIGHTS_HEADING, HOME_HIGHLIGHT_SEPARATOR } from '../constants/homeHighlights';
import { EARLIER_HISTORY_NOTE, PLAYER_NOTES_HEADING } from '../constants/releaseNotes';
import type { ChangeLine, ReleaseBodyInput } from '../types/releaseNotes';

function changeLine({ number, shortSha, title }: ChangeLine): string {
  return `- ${number === undefined ? shortSha : `#${number}`} ${title}`;
}

export function formatReleaseBody(input: ReleaseBodyInput): string {
  const url = `https://github.com/${input.repository}`;
  const deploy = [
    '## Deploy',
    '',
    `- Version: ${input.tag}`,
    `- Deployed: ${input.deployedAt}`,
    `- Commit: [${input.commit}](${url}/commit/${input.commit})`,
    `- Address: ${input.address ?? 'not available'}`,
  ];
  if (input.previousTag !== undefined) {
    const range = `${input.previousTag}...${input.tag}`;
    deploy.push(`- Compare: [${range}](${url}/compare/${range})`);
  }
  const changes = ['## Changes', '', ...input.changes.map(changeLine)];
  if (input.earlierHistoryNotCovered) changes.push('', EARLIER_HISTORY_NOTE);
  const players = [
    `## ${PLAYER_NOTES_HEADING}`,
    '',
    ...input.playerItems.map((item) => `- ${item}`),
  ];
  const highlights =
    input.homeHighlights === undefined || input.homeHighlights.length === 0
      ? []
      : [
          '',
          `## ${HOME_HIGHLIGHTS_HEADING}`,
          '',
          ...input.homeHighlights.map(
            ({ headline, sentence }) => `- ${headline}${HOME_HIGHLIGHT_SEPARATOR}${sentence}`
          ),
        ];
  return [...deploy, '', ...changes, '', ...players, ...highlights, ''].join('\n');
}
