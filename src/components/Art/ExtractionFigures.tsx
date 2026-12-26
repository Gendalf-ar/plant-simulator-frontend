import type { ReactNode } from 'react';
import { BAG_COLORS } from '../../config/equipment/extraction';

const INK = '#22301f';

const Spinning = ({ on, children }: { on: boolean; children: ReactNode }) => (
  <g className={on ? 'motion-safe:animate-spin' : undefined} style={{ transformBox: 'fill-box', transformOrigin: 'center' }}>{children}</g>
);

/** Сеялка: барабан с сеткой над поддоном */
export const SifterFigure = ({ on = false }: { on?: boolean }) => (
  <g>
    <ellipse cy={53} rx={50} ry={5} fill="#1b2430" opacity={0.17} />
    <g stroke={INK} strokeWidth={2.4} strokeLinejoin="round">
      <path d="M -46 34 H 46 L 41 51 H -41 Z" fill="#d9a35c" />
      <path d="M -40 38 H 40 L 38 43 H -38 Z" fill={on ? '#f3da7c' : '#f8ecc6'} strokeWidth={1.4} />
      <path d="M -42 36 L -36 -20 H -28 L -30 36 Z M 42 36 L 36 -20 H 28 L 30 36 Z" fill="#b97a39" />
    </g>
    <Spinning on={on}>
      <circle cy={-10} r={39} fill="#c98d49" stroke={INK} strokeWidth={2.4} />
      <circle cy={-10} r={32} fill="#fff6dc" stroke={INK} strokeWidth={1.8} />
      {[-24, -16, -8, 0, 8, 16, 24].map((d) => {
        const half = Math.sqrt(31 * 31 - d * d);
        return <path key={d} d={`M ${d} ${-10 - half} V ${-10 + half} M ${-half} ${d - 10} H ${half}`} stroke="#d8c08c" strokeWidth={0.9} />;
      })}
      {[[-13, 6], [2, 11], [15, 3], [-3, -2], [10, -9]].map(([x, y]) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <ellipse rx={8} ry={6.4} fill="#79b347" stroke="#2f5d2c" strokeWidth={1.5} />
          <path d="M -4 -1 q 3 -3 5 0 M 0 3 q 3 -2 4 0" stroke="#e58a2f" strokeWidth={1.4} fill="none" strokeLinecap="round" />
        </g>
      ))}
      <path d="M 0 -49 V -42 M 0 22 V 29 M -39 -10 H -32 M 32 -10 H 39" stroke={INK} strokeWidth={3} />
    </Spinning>
    <circle cy={-10} r={5} fill="#cfd6df" stroke={INK} strokeWidth={2} />
    <path d="M -22 -34 Q -12 -44 2 -44" stroke="#fff" strokeWidth={3} strokeLinecap="round" fill="none" opacity={0.6} />
  </g>
);

/** Машинка для стирки цветов со льдом */
export const WasherFigure = ({ on = false }: { on?: boolean }) => (
  <g>
    <ellipse cy={54} rx={46} ry={5} fill="#1b2430" opacity={0.17} />
    <path d="M 34 34 Q 54 34 52 14 T 46 -14" fill="none" stroke={INK} strokeWidth={9} strokeLinecap="round" />
    <path d="M 34 34 Q 54 34 52 14 T 46 -14" fill="none" stroke="#aeb9c9" strokeWidth={5} strokeLinecap="round" />
    <g stroke={INK} strokeWidth={2.4} strokeLinejoin="round">
      <path d="M -30 48 V 54 H -20 V 48 M 20 48 V 54 H 30 V 48" fill="#48536b" />
      <rect x={-38} y={-34} width={76} height={83} rx={10} fill="#f2f5fa" />
      <path d="M -38 -14 V -25 Q -38 -34 -29 -34 H 29 Q 38 -34 38 -25 V -14 Z" fill="#5fb5dc" />
      <path d="M -32 -34 Q -30 -47 -16 -47 H 16 Q 30 -47 32 -34 Z" fill="#d5eef8" />
      <circle cx={-26} cy={-24} r={5.4} fill="#fff" strokeWidth={1.8} />
      <rect x={-12} y={-29} width={27} height={10} rx={3} fill="#22384a" strokeWidth={1.6} />
    </g>
    <path d="M -26 -24 V -28" stroke="#e2574c" strokeWidth={2} strokeLinecap="round" />
    <text x={1.5} y={-21.4} textAnchor="middle" fontFamily="system-ui, sans-serif" fontSize={7.6} fontWeight={800} fill={on ? '#ffd766' : '#8fe3f4'}>{on ? '4 °C' : 'ICE'}</text>
    <circle cx={26} cy={-24} r={3.4} fill={on ? '#7fe06a' : '#9aa6b8'} stroke={INK} strokeWidth={1.4} />
    <circle cy={18} r={27} fill="#aeb9c9" stroke={INK} strokeWidth={2.4} />
    <circle cy={18} r={21.5} fill="#cdeef5" stroke={INK} strokeWidth={1.8} />
    <path d="M -21 14 Q -10 9 0 14 T 21 14 A 21.4 21.4 0 0 1 -21 22 Z" fill="#a8cf86" />
    <Spinning on={on}>
      <circle cy={18} r={20} fill="none" />
      {[[-10, 10, 12], [8, 7, -18], [1, 24, 30], [-12, 25, -10], [13, 21, 8]].map(([x, y, a]) => (
        <rect key={`${x}${y}`} x={-4.6} y={-4.6} width={9.2} height={9.2} rx={2} transform={`translate(${x} ${y}) rotate(${a})`} fill="#f4fcff" stroke="#6ea9c4" strokeWidth={1.3} />
      ))}
      {[[0, 14], [-4, 32], [9, 30]].map(([x, y]) => <ellipse key={x} cx={x} cy={y} rx={4.6} ry={3.6} fill="#6aa53d" stroke="#2f5d2c" strokeWidth={1.2} />)}
    </Spinning>
    <path d="M -15 7 Q -10 0 -2 -0.6" stroke="#fff" strokeWidth={3} strokeLinecap="round" fill="none" opacity={0.85} />
  </g>
);

/** Мешок для стирки: цветная ткань и сетка на дне */
export const WashBagFigure = ({ micron }: { micron: keyof typeof BAG_COLORS }) => (
  <g>
    <ellipse cy={27} rx={19} ry={3} fill="#1b2430" opacity={0.17} />
    <g stroke={INK} strokeWidth={2} strokeLinejoin="round">
      <path d="M -22 -20 L -17 22 Q 0 30 17 22 L 22 -20 Z" fill={BAG_COLORS[micron]} />
      <path d="M -18.2 12 L -17 22 Q 0 30 17 22 L 18.2 12 Q 0 19 -18.2 12 Z" fill="#fff8e2" />
      <ellipse cy={-20} rx={22} ry={6} fill="#3a4152" />
    </g>
    <path d="M -12 15.4 L -11 24.6 M -6 16.4 L -5.6 26 M 0 16.6 V 26.4 M 6 16.4 L 5.6 26 M 12 15.4 L 11 24.6 M -17.4 18 Q 0 25 17.4 18" stroke="#cdb27a" strokeWidth={0.9} fill="none" />
    <path d="M -22 -20 Q -30 -30 -20 -28 M 22 -20 Q 30 -30 20 -28" stroke={INK} strokeWidth={2} fill="none" strokeLinecap="round" />
    <text y={4} textAnchor="middle" fontFamily="system-ui, sans-serif" fontSize={14} fontWeight={800} fill="#fff" stroke={INK} strokeWidth={2.4} paintOrder="stroke">{micron}</text>
  </g>
);

export const IceFigure = () => (
  <g>
    <ellipse cy={27} rx={20} ry={3} fill="#1b2430" opacity={0.17} />
    {[[-10, -13, -14], [8, -15, 16], [-1, -21, 40], [0, -9, 4]].map(([x, y, a]) => (
      <g key={x} transform={`translate(${x} ${y}) rotate(${a})`}>
        <rect x={-7.5} y={-7.5} width={15} height={15} rx={3} fill="#e4f7ff" stroke="#2c5d78" strokeWidth={1.8} />
        <path d="M -4 2 V -4 H 1" stroke="#fff" strokeWidth={2.2} strokeLinecap="round" fill="none" />
      </g>
    ))}
    <path d="M -22 -6 H 22 L 17 26 H -17 Z" fill="#5fb5dc" stroke={INK} strokeWidth={2} strokeLinejoin="round" />
    <path d="M -20.6 2 H 20.6" stroke="#2f7ea6" strokeWidth={2} />
    <path d="M 0 8 V 21 M -5.6 11 L 5.6 18 M 5.6 11 L -5.6 18" stroke="#fff" strokeWidth={2.2} strokeLinecap="round" />
  </g>
);
