const BALLS: [number, number, string][] = [
  [-13, -17, '#e5493a'], [2, -15, '#f4bf3a'], [15, -18, '#4aa3df'], [-7, -29, '#4aa3df'], [8, -31, '#e5493a'],
  [-10, -44, '#f4bf3a'], [3, -46, '#c77be0'], [10, -52, '#f4bf3a'], [-4, -58, '#e5493a'], [3, -69, '#4aa3df'],
];
const LIGHTS: [number, number][] = [[-18, -12], [-5, -20], [9, -23], [18, -13], [-13, -34], [1, -37], [13, -40], [-6, -51], [6, -60], [-2, -66]];

/** Новогодние фигурки. Рисуются так же, как остальные: 0,0 – середина основания */
export const HolidayFigure = ({ id, night }: { id: string; night: boolean }) => (
  <>
    {id === 'figure-newyear-tree' && (
      <g stroke="#1f5230" strokeWidth={1.2}>
        <path d="M -9 0 L -7 -8 H 7 L 9 0 Z" fill="#c9503c" stroke="#74281c" /><path d="M -8.4 -4.4 H 8.4" stroke="#f6d27a" strokeWidth={1.6} />
        <path d="M -24 -9 Q -16 -20 -10 -29 Q -17 -28 -19 -27 Q -12 -38 -8 -48 Q -13 -47 -14 -46 Q -6 -60 0 -78 Q 6 -60 14 -46 Q 13 -47 8 -48 Q 12 -38 19 -27 Q 17 -28 10 -29 Q 16 -20 24 -9 Q 12 -4 0 -6 Q -12 -4 -24 -9 Z" fill="#3a8a4c" />
        <path d="M 0 -78 Q 6 -60 14 -46 Q 13 -47 8 -48 Q 12 -38 19 -27 Q 17 -28 10 -29 Q 16 -20 24 -9 Q 14 -5 6 -6 Q 10 -34 0 -78 Z" fill="#2c7040" stroke="none" />
        <path d="M -19 -27 Q -8 -22 10 -29 M -14 -46 Q -6 -42 8 -48" fill="none" opacity={0.6} />
        <path d="M -21 -11 Q -4 -10 14 -25 M -15 -31 Q 0 -30 11 -43 M -10 -49 Q 0 -50 6 -61" fill="none" stroke="#f6d27a" strokeWidth={1.8} />
        <g fill="#fff" stroke="none" opacity={0.92}><path d="M -24 -9 Q -20 -14 -17 -17 Q -14 -11 -8 -10 Q -16 -5 -24 -9 Z M 24 -9 Q 20 -14 17 -17 Q 15 -11 9 -10 Q 16 -5 24 -9 Z M -19 -27 L -15 -33 Q -13 -28 -8 -28 Q -14 -26 -19 -27 Z M 19 -27 L 15 -33 Q 13 -28 8 -28 Q 14 -26 19 -27 Z M -14 -46 L -10 -52 Q -8 -48 -4 -48 Z M 14 -46 L 10 -52 Q 8 -48 4 -48 Z" /></g>
        {LIGHTS.map(([x, y], i) => <circle key={i} className="art-breeze" style={{ animationDelay: `${-(i % 5) * 0.3}s` }} cx={x} cy={y} r={night ? 4 : 2.6} fill="#ffe58a" stroke="none" />)}
        {BALLS.map(([x, y, color], i) => <g key={i}><circle cx={x} cy={y} r={3} fill={color} stroke="#5a2a1c" strokeWidth={0.7} /><circle cx={x - 1} cy={y - 1} r={0.9} fill="#fff" stroke="none" opacity={0.85} /></g>)}
        <path d="M 0 -89 L 2.6 -82.4 L 9 -82 L 4 -77.6 L 5.8 -71 L 0 -74.8 L -5.8 -71 L -4 -77.6 L -9 -82 L -2.6 -82.4 Z" fill="#ffd84d" stroke="#a9781a" />
      </g>
    )}
    {id === 'figure-snowman' && (
      <g stroke="#7f9ab0" strokeWidth={1.2}>
        <path d="M -20 0 Q -12 -5 0 -4 Q 13 -5 20 0 Q 0 4 -20 0 Z" fill="#f4faff" />
        <path d="M -11 -27 L -24 -36 M -20 -33 l -1 -6 M -20 -33 l -6 1 M 11 -27 L 24 -35 M 20 -32.6 l 1 -6 M 20 -32.6 l 6 1" stroke="#6d4525" strokeWidth={2} />
        <circle cy={-13} r={14} fill="#f7fbff" /><circle cy={-31} r={10.5} fill="#fbfdff" /><circle cy={-46} r={8} fill="#fff" />
        <path d="M 6 -23 A 14 14 0 0 1 8 -2 Q 14 -12 6 -23 Z M 6 -39 A 10.5 10.5 0 0 1 6 -23 Q 11 -31 6 -39 Z" fill="#cfe0ee" stroke="none" />
        <g fill="#2c3440" stroke="none"><circle cx={-2.8} cy={-48} r={1.2} /><circle cx={2.8} cy={-48} r={1.2} /><circle cy={-33} r={1.3} /><circle cy={-28} r={1.3} /><circle cy={-15} r={1.4} /></g>
        <path d="M 0 -46.4 L 10 -44.4 L 0 -43.6 Z" fill="#f08a2c" stroke="#a9551a" strokeWidth={0.8} /><path d="M -3.4 -42 q 3 2 6 0.4" fill="none" stroke="#2c3440" strokeWidth={1} />
        <path d="M -8.6 -41 Q 0 -35 8.6 -41 L 9.4 -37.4 Q 0 -31.6 -9.4 -37.4 Z" fill="#d9412f" stroke="#7d2a22" /><path d="M 4 -36 L 9 -23 L 4 -21.6 L 1 -34.4 Z" fill="#d9412f" stroke="#7d2a22" /><path d="M 5.4 -27 l 3 -1 M 4.6 -30.6 l 3 -1" stroke="#fff" strokeWidth={1.3} />
        <path d="M -9 -52 H 9 L 7.6 -54.4 H 6 V -64 H -6 V -54.4 H -7.6 Z" fill="#343c52" stroke="#1f2536" /><path d="M -6 -56 H 6" stroke="#d9412f" strokeWidth={2.4} />
      </g>
    )}
  </>
);
