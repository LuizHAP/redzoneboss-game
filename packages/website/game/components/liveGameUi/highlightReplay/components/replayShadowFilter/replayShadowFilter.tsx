import type { ReplaySize } from '@game/lib/gamePlay/replayGeometry';

/** The drop shadow under the trails, wide and tall enough for an arc above the field. */
export function ReplayShadowFilter({ id, size }: { id: string; size: ReplaySize }) {
  return (
    <defs>
      <filter
        id={id}
        filterUnits="userSpaceOnUse"
        x={-size.width * 0.1}
        y={-size.height}
        width={size.width * 1.2}
        height={size.height * 3}
      >
        <feDropShadow dx={0} dy={1} stdDeviation={1.5} floodColor="#000000" floodOpacity={0.55} />
      </filter>
    </defs>
  );
}
