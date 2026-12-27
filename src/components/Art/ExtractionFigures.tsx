import type { ReactNode } from 'react';
import { Shot } from './Shot';

const Spinning = ({ on, children }: { on: boolean; children: ReactNode }) => (
  <g className={on ? 'motion-safe:animate-spin' : undefined} style={{ transformBox: 'fill-box', transformOrigin: 'center' }}>{children}</g>
);

const Shadow = ({ y }: { y: number }) => <ellipse cy={y} rx={50} ry={4} fill="#1b2430" opacity={0.2} />;

/** Сеялка: барабан с сеткой над поддоном */
export const SifterFigure = ({ on = false }: { on?: boolean }) => (
  <g>
    <Shadow y={46} />
    <g transform="translate(0 -10)">
      <Spinning on={on}><Shot name="sifter-drum" half={1.05} k={40} /></Spinning>
      <Shot name="sifter-stand" half={1.5} at={-0.15} k={40} />
    </g>
  </g>
);

/** Машинка для стирки цветов со льдом */
export const WasherFigure = ({ on = false }: { on?: boolean }) => (
  <g>
    <Shadow y={53} />
    <g transform="translate(-2 2)">
      <Shot name="washer-body" half={1.5} at={-0.05} k={42} />
      <g transform="translate(0 9.2)">
        <Spinning on={on}><Shot name="washer-load" half={0.62} k={42} /></Spinning>
        <path d="M -17 -9 Q -12 -18 -2 -19.4" stroke="#fff" strokeWidth={3} strokeLinecap="round" fill="none" opacity={0.7} />
      </g>
      <text x={4.2} y={-33.4} textAnchor="middle" dominantBaseline="central" fontFamily="system-ui, sans-serif" fontSize={7.4} fontWeight={800} fill={on ? '#ffd766' : '#8fe3f4'}>{on ? '4 °C' : 'ICE'}</text>
    </g>
  </g>
);
