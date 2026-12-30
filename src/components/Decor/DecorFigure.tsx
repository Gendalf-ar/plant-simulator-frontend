import { EventFigure } from './EventFigures';
import { RareFigure } from './RareFigures';
import { HolidayFigure } from './HolidayFigures';
import { ink, rnd } from '../Art/artUtils';

const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const STONE = '#a9b1b8';

const Glow = ({ x = 0, y, r, color = '#ffd873' }: { x?: number; y: number; r: number; color?: string }) => (
  <g fill={color}><circle cx={x} cy={y} r={r} opacity={0.18} /><circle cx={x} cy={y} r={r * 0.6} opacity={0.3} /></g>
);

const Mushroom = ({ x, h, r }: { x: number; h: number; r: number }) => (
  <g transform={`translate(${x} 0)`} stroke="#7d2a22" strokeWidth={1.2} strokeLinejoin="round">
    <path d={`M -4 0 Q -2.4 ${-h / 2} -3 ${-h} H 3 Q 2.4 ${-h / 2} 4 0 Q 0 2 -4 0 Z`} fill="#fbf1dc" stroke="#a88f68" />
    <path d={`M ${-r} ${-h} Q ${-r} ${-h - r * 1.15} 0 ${-h - r * 1.15} Q ${r} ${-h - r * 1.15} ${r} ${-h} Q 0 ${-h + 4} ${-r} ${-h} Z`} fill="#dd4637" />
    <g fill="#fff" stroke="none"><circle cx={-r * 0.45} cy={-h - r * 0.4} r={r * 0.16} /><circle cx={r * 0.15} cy={-h - r * 0.75} r={r * 0.17} /><circle cx={r * 0.55} cy={-h - r * 0.32} r={r * 0.15} /></g>
  </g>
);

/** Фигурка. 0,0 – середина основания, размер примерно 40 на 60, фонарь и скворечник выше */
export const DecorFigure = ({ id, night }: { id: string; night: boolean }) => {
  const lamp = night ? '#ffe28a' : '#fff6d8';
  return (
    <g strokeLinejoin="round" strokeLinecap="round" pointerEvents="none">
      <ellipse cy={0.5} rx={18} ry={3.4} fill="#2a1c0e" opacity={0.25} />
      <EventFigure id={id} />
      <RareFigure id={id} />
      <HolidayFigure id={id} night={night} />
      {id === 'figure-mushrooms' && <><Mushroom x={5} h={20} r={13} /><Mushroom x={-9} h={10} r={8} /><Mushroom x={16} h={6} r={5} /></>}
      {id === 'figure-gnome' && (
        <g stroke="#4b3426" strokeWidth={1.2}>
          <path d="M -10 0 V -5 H -1 V 0 Z M 1 0 V -5 H 10 V 0 Z" fill="#5a3a26" />
          <path d="M -12 -4 Q -14 -24 0 -25 Q 14 -24 12 -4 Z" fill="#3f7fc0" />
          <path d="M -12.4 -11 H 12.4" stroke="#5a3a26" strokeWidth={3} /><rect x={-3} y={-13.4} width={6} height={5} rx={1} fill="#f2c14b" strokeWidth={0.9} />
          <path d="M -9 -27 Q -11 -13 0 -9.5 Q 11 -13 9 -27 Z" fill="#fdfaf3" stroke="#b9b1a2" />
          <circle cy={-28} r={7.6} fill="#f6c9a2" /><circle cy={-26} r={2.7} fill="#ee9b84" stroke="#b5664f" strokeWidth={0.8} />
          <circle cx={-3} cy={-29.6} r={1} fill="#2c2420" stroke="none" /><circle cx={3} cy={-29.6} r={1} fill="#2c2420" stroke="none" />
          <path d="M -10 -31 Q 0 -36 10 -31 Q 6 -46 3 -55 Q -7 -46 -10 -31 Z" fill="#dc4438" stroke="#7d2a22" /><path d="M -5 -36 Q -2 -43 1 -47" stroke="#fff" strokeWidth={1.8} fill="none" opacity={0.45} />
        </g>
      )}
      {id === 'figure-frog' && (
        <>
          <path d="M -18 0 Q -20 -13 -7 -14 Q 12 -17 18 -8 Q 20 0 16 0 Z" fill={STONE} stroke="#667079" strokeWidth={1.2} /><path d="M -11 -10 Q -4 -12 2 -11.6" stroke="#fff" strokeWidth={1.8} fill="none" opacity={0.5} />
          <g stroke="#2c6a2f" strokeWidth={1.2}>
            <path d="M -13 -13 Q -16 -24 -5 -25 Q 11 -27 13 -13 Q 0 -10 -13 -13 Z" fill="#62b54a" /><path d="M -7 -12.4 Q 0 -20 8 -12.4 Z" fill="#cdeb9f" strokeWidth={0.8} />
            <path d="M -11 -26 Q -12 -36 0 -36 Q 12 -36 11 -26 Q 0 -19 -11 -26 Z" fill="#74c659" />
            <circle cx={-6.4} cy={-36} r={4.2} fill="#74c659" /><circle cx={6.4} cy={-36} r={4.2} fill="#74c659" />
            <circle cx={-6.4} cy={-36.6} r={2.3} fill="#fff" strokeWidth={0.6} /><circle cx={6.4} cy={-36.6} r={2.3} fill="#fff" strokeWidth={0.6} />
            <circle cx={-6} cy={-36.4} r={1.2} fill="#1d2a1d" stroke="none" /><circle cx={6} cy={-36.4} r={1.2} fill="#1d2a1d" stroke="none" />
            <path d="M -6 -27.6 Q 0 -24 6 -27.6" fill="none" />
          </g>
        </>
      )}
      {id === 'figure-lamp' && (
        <>
          {night && <Glow y={-82} r={34} />}
          <g stroke="#1e2733" strokeWidth={1.2}>
            <path d="M -9 0 L -5 -8 H 5 L 9 0 Z" fill="#3d4a5c" /><rect x={-2.4} y={-68} width={4.8} height={61} fill="#4c5a6e" /><path d="M -5 -40 H 5" strokeWidth={3} />
            <path d="M -9 -92 L -6 -70 H 6 L 9 -92 Z" fill={lamp} /><path d="M 0 -92 V -70" strokeWidth={0.9} />
            <path d="M -12 -91 L 0 -103 L 12 -91 Z" fill="#3d4a5c" /><circle cy={-104} r={2} fill="#3d4a5c" /><path d="M -7 -69 H 7" strokeWidth={3} />
          </g>
        </>
      )}
      {id === 'figure-birdhouse' && (
        <g stroke="#6d4525" strokeWidth={1.2}>
          <rect x={-2.6} y={-52} width={5.2} height={52} fill="#a8733f" /><path d="M -13 -48 H 13 V -72 L 0 -84 L -13 -72 Z" fill="#f0b64e" /><path d="M -17 -69 L 0 -86 L 17 -69" fill="none" stroke="#b8433a" strokeWidth={5} />
          <circle cy={-66} r={5} fill="#3b2614" /><path d="M 0 -57 H 7" stroke="#6d4525" strokeWidth={2.4} />
          <g stroke="#28577d" strokeWidth={1}><path d="M 4 -58 Q 5 -67 12 -66 Q 18 -65 16 -59 Q 14 -55 7 -56 L 1 -53 Z" fill="#5ba7de" /><path d="M 17 -63 L 22 -61.6 L 16.6 -60 Z" fill="#f2a63a" stroke="#a9691a" /><circle cx={13.4} cy={-62.6} r={0.9} fill="#1b2430" stroke="none" /></g>
        </g>
      )}
      {id === 'figure-scarecrow' && (
        <g stroke="#5f4322" strokeWidth={1.2}>
          <path d="M 0 0 V -48" stroke="#8b5f35" strokeWidth={4} /><path d="M -21 -38 H 21" stroke="#8b5f35" strokeWidth={3.4} />
          <path d="M -23 -42 l -4 -2 M -23 -38 l -5 1 M -22 -35 l -3 4 M 23 -42 l 4 -2 M 23 -38 l 5 1 M 22 -35 l 3 4 M -7 -11 l -2 6 M 0 -11 v 6 M 7 -11 l 2 6" stroke="#e0b04a" strokeWidth={2} />
          <path d="M -20 -43 H 20 V -33 H 10 V -11 H -10 V -33 H -20 Z" fill="#c9553f" /><path d="M -5 -43 V -11 M 4 -43 V -11 M -20 -38 H 20 M -10 -26 H 10 M -10 -18 H 10" stroke="#7d2a22" strokeWidth={0.9} opacity={0.6} />
          <rect x={2} y={-27} width={8} height={8} fill="#5b8fc4" strokeWidth={0.9} />
          <circle cy={-52} r={9} fill="#f1d9a4" /><path d="M -4.6 -55 l 2.4 2.4 m 0 -2.4 l -2.4 2.4 M 2.2 -55 l 2.4 2.4 m 0 -2.4 l -2.4 2.4 M -4 -48 q 4 3 8 0" fill="none" />
          <path d="M -16 -58 Q 0 -53 16 -58 Q 8 -62 7 -70 H -7 Q -8 -62 -16 -58 Z" fill="#d9a441" /><path d="M -8 -62 H 8" stroke="#a5402f" strokeWidth={2.6} />
        </g>
      )}
      {id === 'figure-cart' && (
        <>
          {range(9).map((i) => (
            <g key={i} transform={`translate(${-15 + i * 3.7} ${-24 - rnd(i + 3) * 11})`}>
              <path d="M 0 0 V 12" stroke="#4c9440" strokeWidth={1.6} /><circle r={4.4} fill={['#f2739c', '#ffd34e', '#b583e8', '#ff8d5a'][i % 4]} stroke={ink(['#f2739c', '#ffd34e', '#b583e8', '#ff8d5a'][i % 4])} strokeWidth={0.8} /><circle r={1.6} fill="#fff6d0" />
            </g>
          ))}
          <g stroke="#6d4525" strokeWidth={1.3}>
            <path d="M 14 -18 L 25 -22" strokeWidth={3} /><path d="M -20 -20 H 18 L 13 -7 H -15 Z" fill="#c98a4e" /><path d="M -18 -14 H 16" strokeWidth={0.9} opacity={0.6} /><path d="M 11 -7 V 0" strokeWidth={3} />
            <circle cx={-8} cy={-7} r={7} fill="#8d5e34" /><circle cx={-8} cy={-7} r={4.6} fill="#e6c08a" strokeWidth={0.9} /><path d="M -8 -12 V -2 M -13 -7 H -3" strokeWidth={1} />
          </g>
        </>
      )}
      {id === 'figure-toro' && (
        <>
          {night && <Glow y={-33} r={26} />}
          <g fill={STONE} stroke="#5f6972" strokeWidth={1.2}>
            <path d="M -14 0 L -11 -6 H 11 L 14 0 Z" /><path d="M -5 -6 L -4 -21 H 4 L 5 -6 Z" /><path d="M -12 -21 H 12 L 9 -26 H -9 Z" /><rect x={-8} y={-40} width={16} height={14} /><rect x={-4.6} y={-37} width={9.2} height={9} rx={1} fill={lamp} />
            <path d="M -19 -39 Q -9 -43 -5 -51 H 5 Q 9 -43 19 -39 Q 0 -36 -19 -39 Z" fill="#c0c7cc" /><path d="M -3 -51 Q -4 -58 0 -60 Q 4 -58 3 -51 Z" />
            <path d="M -13 -3 q 3 -3 6 0 M 6 -23 q 3 -2 5 1" stroke="#6fa04f" strokeWidth={2.6} fill="none" />
          </g>
        </>
      )}
      {id === 'figure-cat' && (
        <g stroke="#7d4313" strokeWidth={1.3}>
          <g transform="translate(11 -4)"><path className="art-sway" d="M 0 0 Q 13 0 11 -12 Q 10 -19 15 -20" fill="none" stroke="#7d4313" strokeWidth={7} /><path className="art-sway" d="M 0 0 Q 13 0 11 -12 Q 10 -19 15 -20" fill="none" stroke="#ee9440" strokeWidth={4.6} /></g>
          <path d="M -12 0 Q -16 -16 -7 -26 H 7 Q 16 -16 12 0 Z" fill="#ee9440" /><path d="M -5 -1 Q -7 -15 0 -20 Q 7 -15 5 -1 Z" fill="#fff0da" stroke="none" />
          <path d="M -12 -10 l 5 1 M -11 -15 l 5 1 M 12 -10 l -5 1 M 11 -15 l -5 1" stroke="#c0641c" strokeWidth={2} />
          <path d="M -9 0 Q -9 -5 -5 -5 Q -1 -5 -1 0 Z M 1 0 Q 1 -5 5 -5 Q 9 -5 9 0 Z" fill="#fff0da" />
          <path d="M -12 -32 L -12 -45 L -5 -40 H 5 L 12 -45 V -32 Q 11 -22 0 -22 Q -11 -22 -12 -32 Z" fill="#f29c49" /><path d="M -10 -41 l 0 4 l 3 -2 Z M 10 -41 l 0 4 l -3 -2 Z" fill="#f7b9a8" stroke="none" />
          <path d="M -2.6 -39 v 4 M 0 -39.6 v 5 M 2.6 -39 v 4" stroke="#c0641c" strokeWidth={1.4} />
          <ellipse cx={-5} cy={-31.6} rx={2} ry={2.5} fill="#6fbf4f" strokeWidth={0.8} /><ellipse cx={5} cy={-31.6} rx={2} ry={2.5} fill="#6fbf4f" strokeWidth={0.8} /><path d="M -5 -33 v 2.8 M 5 -33 v 2.8" stroke="#1d2a1d" strokeWidth={1.1} />
          <path d="M -1.6 -28.4 H 1.6 L 0 -26.6 Z" fill="#e5746b" strokeWidth={0.7} /><path d="M 0 -26.6 q -2 2.4 -3.6 0.6 M 0 -26.6 q 2 2.4 3.6 0.6" fill="none" strokeWidth={0.9} /><path d="M -9 -27.6 l -8 -1 M -9 -26 l -7 1.6 M 9 -27.6 l 8 -1 M 9 -26 l 7 1.6" strokeWidth={0.7} />
        </g>
      )}
      {id === 'figure-fountain' && (
        <g stroke="#5f6972" strokeWidth={1.2}>
          <path d="M -21 -10 H 21 L 17 0 H -17 Z" fill="#c3cad0" /><ellipse cy={-10} rx={21} ry={4} fill="#69bfe8" /><path d="M -3.4 -11 L -2.6 -33 H 2.6 L 3.4 -11 Z" fill="#c3cad0" />
          <path d="M -12 -35 H 12 Q 9 -28 0 -28 Q -9 -28 -12 -35 Z" fill="#d5dade" /><ellipse cy={-35} rx={12} ry={2.6} fill="#8fd3f5" />
          <g fill="none" stroke="#7cc8ef" strokeWidth={2.2}><path className="art-breeze" d="M 0 -36 Q -1 -52 -8 -45 Q -11 -42 -11 -36 M 0 -36 Q 1 -52 8 -45 Q 11 -42 11 -36" /><path className="art-breeze" style={{ animationDelay: '-0.7s' }} d="M -12 -34 Q -17 -28 -16 -12 M 12 -34 Q 17 -28 16 -12" /><path d="M 0 -36 V -49" /></g>
          <path d="M -10 -11 q 4 1.6 8 0 M 4 -9 q 4 1.4 8 -0.4" stroke="#fff" strokeWidth={1.2} fill="none" opacity={0.8} />
        </g>
      )}
      {id === 'figure-gold-can' && (
        <g stroke="#8a5a10" strokeWidth={1.3}>
          <path d="M -17 0 L -14 -13 H 14 L 17 0 Z" fill="#7b5238" stroke="#4b2f1d" /><rect x={-7} y={-9.4} width={14} height={5.6} rx={1} fill="#ffe08a" strokeWidth={0.8} />
          <path d="M 7 -32 Q 22 -34 18 -21 Q 15 -16 9 -17" fill="none" strokeWidth={5.4} /><path d="M 7 -32 Q 22 -34 18 -21 Q 15 -16 9 -17" fill="none" stroke="#f7c843" strokeWidth={2.8} />
          <path d="M -7 -20 L -18 -34" strokeWidth={6} /><path d="M -7 -20 L -18 -34" stroke="#f7c843" strokeWidth={3.4} /><path d="M -23 -34 L -14 -40 L -13 -34 L -19 -30 Z" fill="#ffd95e" />
          <path d="M -9 -13 L -8 -35 H 8 L 10 -13 Z" fill="#f7c843" /><ellipse cy={-35} rx={8} ry={2.4} fill="#b07a18" /><path d="M -4.6 -31 L -5 -17" stroke="#fff6cf" strokeWidth={2.6} /><path d="M -8.6 -24 H 9" strokeWidth={0.9} opacity={0.6} />
          <path className="art-breeze" d="M 14 -48 v 8 M 10 -44 h 8 M -12 -52 v 6 M -15 -49 h 6" stroke="#ffd95e" strokeWidth={1.6} />
        </g>
      )}
    </g>
  );
};
