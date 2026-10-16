/** The ball as the field draws it, centered on 0,0 and pointing along x: 15 by 9 with a white edge. */
export function FootballShape() {
  return (
    <>
      <ellipse rx={7.5} ry={4.6} fill="#8b4a23" stroke="#ffffff" strokeWidth={1.5} />
      <path
        d="M-3,0L3,0M-1.6,-1.4L-1.6,1.4M0,-1.4L0,1.4M1.6,-1.4L1.6,1.4"
        stroke="#ffffff"
        strokeWidth={1}
        strokeLinecap="round"
      />
    </>
  );
}
