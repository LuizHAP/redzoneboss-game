import type { ReplayScene } from './replayTypes';

/** The whole play played faster or slower by `factor`: its segments, marks, lights and stop. */
export function squeezed(scene: ReplayScene, factor: number): ReplayScene {
  const at = (time: number) => time * factor;
  return {
    ...scene,
    segments: scene.segments.map((s) => ({ ...s, start: at(s.start), end: at(s.end) })),
    marks: scene.marks.map((mark) => ({ ...mark, time: at(mark.time) })),
    lights: scene.lights.map((light) => ({ ...light, start: at(light.start) })),
    stop: at(scene.stop),
  };
}
