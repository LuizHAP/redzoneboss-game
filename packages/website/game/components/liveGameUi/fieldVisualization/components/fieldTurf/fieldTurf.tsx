import { fieldPercent } from '@game/lib/gamePlay/fieldScale';

const STRIPES = Array.from({ length: 20 }, (_, i) => i * 5);
const LINES = Array.from({ length: 21 }, (_, i) => i * 5);
const NUMBERED = [10, 20, 30, 40, 50, 60, 70, 80, 90];
const STRIPE_WIDTH = `${(5 / 120) * 100}%`;
const PLAYING_WIDTH = `${(100 / 120) * 100}%`;

// One tick a yard: the 5-yard lines are drawn over theirs
const HASHES = 'repeating-linear-gradient(90deg, rgba(255,255,255,0.4) 0 1px, transparent 1px 1%)';
const HASH_ROWS = [
  'top-0 h-[5px]',
  'top-[calc(38%-3px)] h-[6px]',
  'top-[calc(62%-3px)] h-[6px]',
  'bottom-0 h-[5px]',
];

function lineStyle(yard: number) {
  const goalLine = yard === 0 || yard === 100;
  return {
    left: fieldPercent(yard),
    width: goalLine ? 3 : yard % 10 === 0 ? 1.6 : 1,
    opacity: goalLine ? 0.95 : 0.6,
  };
}

/** The turf between the goal lines: 5-yard stripes, the lines, a tick every yard and the numbers. */
export function FieldTurf() {
  return (
    <>
      {STRIPES.map((yard, i) => (
        <div
          key={`stripe-${yard}`}
          data-testid="turf-stripe"
          className="absolute inset-y-0"
          style={{
            left: fieldPercent(yard),
            width: STRIPE_WIDTH,
            backgroundColor: i % 2 === 0 ? '#2a6330' : '#2f6e35',
          }}
        />
      ))}
      {HASH_ROWS.map((row) => (
        <div
          key={row}
          className={`absolute hidden sm:block ${row}`}
          style={{ left: fieldPercent(0), width: PLAYING_WIDTH, backgroundImage: HASHES }}
        />
      ))}
      {LINES.map((yard) => (
        <div
          key={`line-${yard}`}
          className="absolute inset-y-0 -translate-x-1/2 bg-white"
          style={lineStyle(yard)}
        />
      ))}
      {NUMBERED.flatMap((yard) =>
        ['top-[16%]', 'top-[84%]'].map((row) => (
          <span
            key={`${yard}-${row}`}
            className={`absolute -translate-x-1/2 -translate-y-1/2 font-display font-semibold leading-none text-white/50 ${row}`}
            style={{ left: fieldPercent(yard), fontSize: 'clamp(10px, 10cqh, 26px)' }}
          >
            {yard <= 50 ? yard : 100 - yard}
          </span>
        ))
      )}
    </>
  );
}
