import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

import { describe, expect, it } from 'vitest';

const GAME_DIR = join(__dirname, '../../..');
const SCANNED = ['components', 'screens'].map((dir) => join(GAME_DIR, dir));

const WRITES_ABBREVIATION = /\babbreviation\b|\b\w*Abbr\b|\boffenseTeamAbbreviation\b/;
const USES_TEAM_MARK = /teamMark\/teamMark'|teamLabel\/teamLabel'/;

// A file that draws a team mark or label may write the abbreviation beside it. One that does not
// must be listed here with the reason its abbreviation is text.
const TEXT_ABBREVIATIONS: Record<string, string> = {
  'components/team/teamMark/teamMark.tsx': 'draws the box that stands in for a missing logo',
  'components/team/teamLabel/teamLabel.tsx': 'the label is the mark plus the abbreviation',
  'components/liveGameUi/coinTossScene/components/coinFace/coinFace.tsx':
    'draws the logo itself on the coin; the abbreviation is only its fallback face',
  'components/liveGameUi/fieldVisualization/components/endZone/endZone.tsx':
    'the team name painted in the end zone, part of the field art',
  'components/liveGameUi/highlightReplay/components/replayStage/replayStage.tsx':
    "the replay's word lines are sentences that name the team",
  'components/liveGameUi/fieldVisualization/components/sketchBigWord/sketchBigWord.tsx':
    "the word's line over a play with players is a sentence that names the team",
  'components/liveGameUi/highlightReplay/components/replayBadge/replayBadge.tsx':
    "only measures the badge's width; the logo is drawn by the team line",
  'components/liveGameUi/highlightReplay/components/teamLine/components/teamLogo/teamLogo.tsx':
    'the fallback of a logo at the height of a text line, where the mark has no room for a box',
  'components/hq/weekGameCard/components/strengthBar/strengthBar.tsx':
    'a sentence ("OVR edge: KC +3")',
  'screens/franchiseScreen/franchiseScreen.tsx': 'filters teams by abbreviation, shows nothing',
  'components/liveGameUi/broadcastScoreboard/components/levelNotice/levelNotice.tsx':
    'a sentence ("TB passou para Agressivo")',
  'components/liveGameUi/broadcastScoreboard/components/levelStrip/levelStrip.tsx':
    'a line of text under the bar ("TB · Agressivo"), where the mark has no room',
  'components/liveGameUi/playByPlayCommentary.tsx':
    'the team table that turns a team id in a description into its name, and the offense lookup',
};

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return /\.tsx$/.test(name) && !/\.test\.tsx$/.test(name) ? [path] : [];
  });
}

describe('team labels in the game', () => {
  it('writes a team abbreviation only through the team mark, or in a listed text', () => {
    const offenders = SCANNED.flatMap(sourceFiles)
      .map((file) => relative(GAME_DIR, file))
      .filter((file) => TEXT_ABBREVIATIONS[file] === undefined)
      .filter((file) => {
        const source = readFileSync(join(GAME_DIR, file), 'utf8');
        return WRITES_ABBREVIATION.test(source) && !USES_TEAM_MARK.test(source);
      });

    expect(offenders).toEqual([]);
  });

  it('lists only files that still write an abbreviation', () => {
    const stale = Object.keys(TEXT_ABBREVIATIONS).filter(
      (file) => !WRITES_ABBREVIATION.test(readFileSync(join(GAME_DIR, file), 'utf8'))
    );

    expect(stale).toEqual([]);
  });
});
