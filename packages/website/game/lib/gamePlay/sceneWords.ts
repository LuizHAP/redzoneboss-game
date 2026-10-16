import { bigWordOf } from './bigWords';
import { HIGHLIGHT_REPLAY_MS } from './fieldHighlights';
import { attacksRight } from './fieldOrientation';
import type { ReplayScene } from './replayTypes';
import type { FieldHighlight } from './types';

/** The word comes in a beat after the ball stops, and stays at least this long */
const WORD_DELAY_MS = 80;
const WORD_MIN_MS = 1100;
/** The neutral words, NO GOOD and the quarter's end, are smaller */
const NEUTRAL_SIZE = 0.72;
const QUARTER_END = { start: 300, end: 2300, size: NEUTRAL_SIZE };

/** The whole play played faster, so its word still has its time on screen. */
function squeezed(scene: ReplayScene, factor: number): ReplayScene {
  const at = (time: number) => time * factor;
  return {
    ...scene,
    segments: scene.segments.map((s) => ({ ...s, start: at(s.start), end: at(s.end) })),
    marks: scene.marks.map((mark) => ({ ...mark, time: at(mark.time) })),
    lights: scene.lights.map((light) => ({ ...light, start: at(light.start) })),
    stop: at(scene.stop),
  };
}

/**
 * A big moment's word on its replay: in after the ball stops until the replay ends, the play
 * squeezed when it is long; a touchdown flashes the end zone it was scored in.
 */
export function withBigWord(scene: ReplayScene, highlight: FieldHighlight): ReplayScene {
  const word = bigWordOf(highlight);
  if (!word) return { ...scene, word: null };
  if (highlight.kind === 'end_of_quarter') {
    return { ...scene, word: { ...word, ...QUARTER_END, origin: 'center' } };
  }

  const latest = HIGHLIGHT_REPLAY_MS - WORD_MIN_MS;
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
      end: HIGHLIGHT_REPLAY_MS,
      size: word.tone === 'neutral' ? NEUTRAL_SIZE : 1,
      origin: word.team === null ? 'center' : towardRight ? 'left' : 'right',
    },
  };
}
