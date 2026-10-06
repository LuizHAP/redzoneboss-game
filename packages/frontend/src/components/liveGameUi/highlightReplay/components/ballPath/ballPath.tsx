import * as React from 'react';

export interface BallPathProps {
  /** Where the ball was snapped and where the play ended, in % of the drawn field */
  from: number;
  to: number;
  color: string;
}

// Runs into the end zone stop a little past the goal line, inside the drawn end zone
const clamp = (position: number) => Math.min(105, Math.max(-5, position));

export function BallPath({ from, to, color }: BallPathProps) {
  const [arrived, setArrived] = React.useState(false);

  React.useEffect(() => {
    const frame = requestAnimationFrame(() => setArrived(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  const start = clamp(from);
  const end = clamp(to);

  return (
    <>
      <div
        data-testid="highlight-trail"
        className="absolute top-1/2 h-1.5 -translate-y-1/2 rounded-full opacity-60 transition-all duration-1000 ease-out"
        style={{
          left: `${Math.min(start, arrived ? end : start)}%`,
          width: `${arrived ? Math.abs(end - start) : 0}%`,
          backgroundColor: color,
        }}
      />
      <div
        data-testid="highlight-ball"
        className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 transition-all duration-1000 ease-out"
        style={{ left: `${arrived ? end : start}%` }}
      >
        <div className="h-5 w-7 rounded-full border-2 border-white bg-amber-700 shadow-lg" />
      </div>
    </>
  );
}
