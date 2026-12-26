const INK = '#22301f';

const Snowflake = ({ x, y, size }: { x: number; y: number; size: number }) => (
  <g transform={`translate(${x} ${y}) scale(${size})`} stroke="#fff" strokeWidth={2} strokeLinecap="round" fill="none">
    {[0, 60, 120].map((a) => <path key={a} d="M 0 -8 V 8 M -2.4 -6.4 L 0 -4 L 2.4 -6.4 M -2.4 6.4 L 0 4 L 2.4 6.4" transform={`rotate(${a})`} />)}
  </g>
);

const Bud = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <ellipse rx={5} ry={4.2} fill="#8cc46c" stroke="#2f5d2c" strokeWidth={1.2} />
    <path d="M -2.6 -1.6 h 1 M 0.4 -2.2 h 1 M -0.6 1 h 1 M 2.4 0.4 h 0.6" stroke="#fff" strokeWidth={1.6} strokeLinecap="round" />
  </g>
);

/** Морозилка с открытой дверцей и полками */
export const SmallFreezerFigure = () => (
  <g>
    <ellipse cx={2} cy={28} rx={25} ry={3} fill="#1b2430" opacity={0.17} />
    <g stroke={INK} strokeWidth={2} strokeLinejoin="round">
      <rect x={-20} y={-27} width={32} height={54} rx={5} fill="#e9eef6" />
      <rect x={-15.6} y={-22.6} width={23.2} height={45} rx={2.4} fill="#a9dcf0" strokeWidth={1.5} />
      <path d="M 12 -26 L 26 -20 V 25 L 12 27 Z" fill="#5fb5dc" />
    </g>
    <path d="M -15 -8 H 7 M -15 7.4 H 7" stroke="#f3fbff" strokeWidth={2.4} />
    {[[-10, -13], [0, -12.6], [-6, 2.4], [3, 2.8], [-10, 17.4], [0, 17.8]].map(([x, y]) => <Bud key={`${x}${y}`} x={x} y={y} />)}
    <path d="M -15 -22 l 2.4 6 l 2.4 -6 l 2 4 l 2 -4 M 1 -22 l 2 5 l 2.4 -5" fill="#f3fbff" stroke="#f3fbff" strokeWidth={1} strokeLinejoin="round" />
    <Snowflake x={19} y={-5} size={0.56} />
    <path d="M 22.6 6 V 15" stroke={INK} strokeWidth={2.2} strokeLinecap="round" />
  </g>
);

/** Морозильный ларь с поднятой крышкой */
export const ChestFreezerFigure = () => (
  <g>
    <ellipse cy={27} rx={29} ry={3} fill="#1b2430" opacity={0.17} />
    <g stroke={INK} strokeWidth={2} strokeLinejoin="round">
      <path d="M -24 -6 L -20 -27 H 20 L 24 -6 Z" fill="#d5eef8" />
      <path d="M -26 -6 H 26 L 23 1 H -23 Z" fill="#a9dcf0" />
    </g>
    {[[-16, -5], [-7, -6.4], [2, -5], [11, -6.2], [18, -4.6], [-11, -10], [6, -10.4]].map(([x, y]) => <Bud key={`${x}${y}`} x={x} y={y} />)}
    <g stroke={INK} strokeWidth={2} strokeLinejoin="round">
      <rect x={-28} y={-2} width={56} height={28} rx={4} fill="#5fb5dc" />
      <rect x={-28} y={-2} width={56} height={5} rx={2.4} fill="#e9eef6" strokeWidth={1.6} />
      <rect x={12} y={15} width={11} height={6} rx={1.6} fill="#22384a" strokeWidth={1.3} />
    </g>
    <path d="M 15 18 H 20" stroke="#8fe3f4" strokeWidth={1.8} strokeLinecap="round" />
    <Snowflake x={-10} y={14} size={0.8} />
  </g>
);
