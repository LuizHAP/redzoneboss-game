import { MARK_IN_MS } from './replayTimeline';
import type { ReplayScene } from './replayTypes';

/** The word's band opens in 180 ms and its text is in 320 ms after it starts */
const WORD_IN_MS = 320;

/**
 * A replay's last frame from its first moment, for less motion: every part moved back so it has
 * already come in when the replay starts, the word in until its end, the lights steady and no flash.
 */
export function stillSceneOf(scene: ReplayScene): ReplayScene {
  const settled = Math.max(
    scene.stop + MARK_IN_MS,
    ...scene.marks.map(({ time }) => time + MARK_IN_MS),
    ...scene.segments.map(({ end }) => end),
    scene.word ? scene.word.start + WORD_IN_MS : 0
  );
  const back = (time: number) => time - settled;

  return {
    ...scene,
    segments: scene.segments.map((s) => ({ ...s, start: back(s.start), end: back(s.end) })),
    marks: scene.marks.map((mark) => ({ ...mark, time: back(mark.time) })),
    stop: back(scene.stop),
    // A light that keeps nothing is a flash
    lights: scene.lights
      .filter(({ rest }) => rest > 0)
      .map((light) => ({ ...light, start: back(light.start), fade: Infinity })),
    word: scene.word ? { ...scene.word, start: back(scene.word.start) } : null,
  };
}
