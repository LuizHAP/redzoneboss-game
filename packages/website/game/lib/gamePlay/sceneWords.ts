import { bigWordOf } from './bigWords';
import { attacksRight } from './fieldOrientation';
import { FINAL_WORD_START_MS } from './finalHighlight';
import { HIGHLIGHT_REPLAY_MS, replayMsOf } from './replayLength';
import type { ReplayScene } from './replayTypes';
import { squeezed } from './squeezeScene';
import type { FieldHighlight } from './types';

/** The word comes in a beat after the ball stops, and stays at least this long */
const WORD_DELAY_MS = 80;
const WORD_MIN_MS = 900;
/** The neutral words, NO GOOD and the quarter's end, are smaller */
const NEUTRAL_SIZE = 0.72;
const QUARTER_END = { start: 300, end: HIGHLIGHT_REPLAY_MS - 500, size: NEUTRAL_SIZE };
/** The game's end stays on the field */
const GAME_END = { start: FINAL_WORD_START_MS, end: Infinity, size: NEUTRAL_SIZE };

/**
 * A big moment's word on its replay: in after the ball stops until the replay ends, the play
 * squeezed when it is long; a touchdown flashes the end zone it was scored in.
 */
export function withBigWord(scene: ReplayScene, highlight: FieldHighlight): ReplayScene {
  const word = bigWordOf(highlight);
  if (!word) return { ...scene, word: null };
  if (highlight.kind === 'end_of_quarter' || highlight.kind === 'final') {
    const timing = highlight.kind === 'final' ? GAME_END : QUARTER_END;
    return { ...scene, word: { ...word, ...timing, origin: 'center' } };
  }

  const length = replayMsOf(highlight);
  const latest = length - WORD_MIN_MS;
  const timed =
    scene.stop + WORD_DELAY_MS > latest
      ? squeezed(scene, (latest - WORD_DELAY_MS) / scene.stop)
      : scene;
  const start = timed.stop + WORD_DELAY_MS;
  const towardRight = word.team !== null && attacksRight(word.team === 'home', highlight.quarter);
  const scorer = highlight.teamIsHome === highlight.offenseIsHome ? 'attacked' : 'own';
  const touchdown = word.text === 'TOUCHDOWN';

  return {
    ...timed,
    lights: touchdown
      ? [
          ...timed.lights,
          { endZone: scorer, color: '#ffffff', start, opacity: 0.5, fade: 500, rest: 0 },
        ]
      : timed.lights,
    word: {
      ...word,
      start,
      end: length,
      size: word.tone === 'neutral' ? NEUTRAL_SIZE : 1,
      origin: word.team === null ? 'center' : towardRight ? 'left' : 'right',
    },
  };
}
