import type { ReactNode } from 'react';
import { ink } from './artUtils';

// Прессы нарисованы по фотографиям настоящих. 0,0 – середина, рисунок помещается в рамку -60…60.

interface PressFigureProps {
  /** 0 – плиты открыты, 1 – сжаты */
  closed?: number;
  /** Плиты нагреты, пульт светится */
  hot?: boolean;
  /** Надпись на экране пульта */
  screen?: string;
}

const GRADIENTS: { id: string; stops: string[]; across?: boolean }[] = [
  { id: 'pr-black', stops: ['#4a515f', '#2b303b', '#1d212a'] },
  { id: 'pr-black-x', stops: ['#2a2f3a', '#4b5362', '#23272f'], across: true },
  { id: 'pr-blue-x', stops: ['#1d3f9e', '#4f7fe6', '#16307d'], across: true },
  { id: 'pr-green-x', stops: ['#1d6b3a', '#43a866', '#165530'], across: true },
  { id: 'pr-cap', stops: ['#4fb574', '#1f7a43'] },
  { id: 'pr-lime', stops: ['#c3ee5c', '#8ccf2a'] },
  { id: 'pr-steel-x', stops: ['#8f99aa', '#f4f7fb', '#7e899c'], across: true },
  { id: 'pr-steel', stops: ['#f1f4f9', '#a9b3c4'] },
  { id: 'pr-plate', stops: ['#8d94a3', '#565d6c'] },
  { id: 'pr-hot', stops: ['#ffb27a', '#d9602f'] },
];

const Defs = () => (
  <defs>
    {GRADIENTS.map(({ id, stops, across }) => (
      <linearGradient key={id} id={id} x1="0" y1="0" x2={across ? 1 : 0} y2={across ? 0 : 1}>
        {stops.map((color, i) => <stop key={i} offset={i / (stops.length - 1)} stopColor={color} />)}
      </linearGradient>
    ))}
  </defs>
);

const Moving = ({ y, children }: { y: number; children: ReactNode }) => (
  <g style={{ transform: `translateY(${y}px)`, transition: 'transform 1s ease-in-out' }}>{children}</g>
);

const BLACK = '#14171d';
const LIME = ink('#8ccf2a');

/** Мешок с цветами и капли розина на бумаге */
const Charge = ({ y, width, closed }: { y: number; width: number; closed: number }) => (
  <g style={{ opacity: closed > 0 ? 1 : 0, transition: 'opacity 0.3s' }} opacity={closed > 0 ? 1 : 0}>
    <path d={`M ${-width / 2} ${y} H ${width / 2}`} stroke="#fff8e6" strokeWidth={1.6} strokeLinecap="round" />
    <path d={`M ${-width / 2 + 2} ${y} q -3 1 -2.4 4 q 1.4 2 2.6 0 q 0 -2 1.6 -3.4 Z M ${width / 2 - 2} ${y} q 3 1 2.4 5 q -1.4 2 -2.6 0 q 0 -2 -1.6 -4.4 Z`} fill="#f0a92b" stroke="#9a5f0b" strokeWidth={0.6} />
  </g>
);

/** Extraction Point NEO: чёрная рама с зелёными вставками и синим домкратом */
export const NeoPressFigure = ({ closed = 0, hot = false, screen = '' }: PressFigureProps) => (
  <g strokeLinejoin="round" strokeLinecap="round">
    <Defs />
    <ellipse cx={2} cy={55} rx={47} ry={4} fill="#1b2430" opacity={0.18} />
    {/* Лапы */}
    <path d="M -27 47 L -46 56 L -43 58 L -23 53 Z M 31 47 L 50 56 L 47 58 L 27 53 Z" fill="url(#pr-black)" stroke={BLACK} strokeWidth={1} />
    <path d="M -38 54 L -34 52.2 M 42 54 L 38 52.2" stroke="#7a8396" strokeWidth={1.1} />
    {/* Ручка с прорезью */}
    <path fillRule="evenodd" d="M -21 -39 V -47 L -11 -57 H 15 L 25 -47 V -39 Z M -7 -52 Q -11 -52 -11 -48.5 Q -11 -45 -7 -45 H 11 Q 15 -45 15 -48.5 Q 15 -52 11 -52 Z" fill="url(#pr-black)" stroke={BLACK} strokeWidth={1.1} />
    <path d="M -7 -53.8 H 11" stroke="#8ccf2a" strokeWidth={0.9} strokeDasharray="1.6 0.9" />
    <text x={2} y={-41} textAnchor="middle" fontSize={3.6} fontWeight={800} fontFamily="system-ui, sans-serif" fill="#a6e043">NEO</text>
    {[-19, 23].map((x) => <rect key={x} x={x - 2.4} y={-43} width={4.8} height={4} rx={1} fill="url(#pr-steel)" stroke="#5b6679" strokeWidth={0.7} />)}
    {/* Рама */}
    <path fillRule="evenodd" d="M -26 -39 H 30 Q 32 -39 32 -37 V 50 Q 32 52 30 52 H -26 Q -28 52 -28 50 V -37 Q -28 -39 -26 -39 Z M -17 -31 V 45 H 21 V -31 Z" fill="url(#pr-black)" stroke={BLACK} strokeWidth={1.2} />
    <path d="M -25 -36.6 H 26" stroke="#8a93a5" strokeWidth={1.1} opacity={0.8} />
    {[-25.6, 23.4].map((x) => [-33, -3, 26].map((y) => (
      <g key={`${x}${y}`}>
        <rect x={x} y={y} width={6.2} height={20} rx={1.6} fill="url(#pr-lime)" stroke={LIME} strokeWidth={0.8} />
        <rect x={x + 1.9} y={y + 3} width={2.4} height={14} rx={1} fill="#2b303b" />
      </g>
    )))}
    <rect x={-17} y={-31} width={38} height={76} fill="#f3ead2" opacity={0.35} />
    {/* Направляющие */}
    <path d="M -14 -31 V 0 M 18 -31 V 0" stroke="#7e899c" strokeWidth={2} />
    <path d="M -14.5 -31 V 0 M 17.5 -31 V 0" stroke="#eef2f8" strokeWidth={0.8} />
    {/* Верхняя плита */}
    <rect x={-11.5} y={-31} width={27} height={6} rx={0.8} fill={hot ? 'url(#pr-hot)' : 'url(#pr-plate)'} stroke="#343a47" strokeWidth={0.9} style={{ transition: 'fill 0.4s' }} />
    <path d="M -9 -28 h 2 m 2 1 h 2 m 2 -1.4 h 2 m 2 1.4 h 2 m 2 -1 h 2 m 2 0.8 h 1" stroke="#fff" strokeWidth={0.8} opacity={0.55} />
    <Moving y={-12.4 * closed}>
      {/* Шток и нижняя плита на полке */}
      <rect x={-1.6} y={-2} width={7.2} height={18} fill="url(#pr-steel-x)" stroke="#5b6679" strokeWidth={0.8} />
      <rect x={-17.6} y={-3.4} width={39.2} height={3} rx={0.8} fill="url(#pr-black)" stroke={BLACK} strokeWidth={0.8} />
      <rect x={-11.5} y={-11.5} width={27} height={8} rx={0.8} fill={hot ? 'url(#pr-hot)' : 'url(#pr-plate)'} stroke="#343a47" strokeWidth={0.9} />
      <path d="M -9 -8 h 2 m 2 1.6 h 2 m 2 -2 h 2 m 2 2 h 2 m 2 -1.6 h 2 m 2 1.2 h 1" stroke="#fff" strokeWidth={0.8} opacity={0.55} />
      <g transform="translate(2 0)"><Charge y={-12.2} width={24} closed={closed} /></g>
    </Moving>
    {/* Домкрат */}
    <path d="M -12 39 H 17 L 19 46 H -14 Z" fill="url(#pr-blue-x)" stroke="#12276a" strokeWidth={1} />
    <path d="M -9 39 V 12 Q -9 7 -4 7 H 8 Q 13 7 13 12 V 39 Z" fill="url(#pr-blue-x)" stroke="#12276a" strokeWidth={1.1} />
    <path d="M -5.6 12 V 36" stroke="#fff" strokeWidth={1.8} opacity={0.5} />
    <rect x={-2.6} y={16} width={13} height={18} rx={1} fill="#2b5cc7" stroke="#bcd0ff" strokeWidth={0.6} />
    <text x={3.9} y={24.6} textAnchor="middle" fontSize={6.4} fontWeight={800} fontFamily="system-ui, sans-serif" fill="#fff">6т</text>
    <path d="M -0.6 28 H 8.4 M -0.6 31 H 8.4" stroke="#dbe6ff" strokeWidth={1.1} />
    <path d="M 13 30 L 18 27 V 39 H 13 Z" fill="url(#pr-blue-x)" stroke="#12276a" strokeWidth={0.9} />
    <circle cx={4} cy={42.6} r={1.7} fill="#e8472f" stroke="#8c2015" strokeWidth={0.6} />
    {/* Рычаг в держателе */}
    <rect x={37} y={4} width={4.6} height={35} rx={1} fill="url(#pr-blue-x)" stroke="#12276a" strokeWidth={0.8} />
    <rect x={35.4} y={-42} width={7.8} height={48} rx={2} fill="url(#pr-black-x)" stroke={BLACK} strokeWidth={0.9} />
    <path d="M 37.4 -38 V 2 M 39.4 -38 V 2 M 41.4 -38 V 2" stroke="#7a8396" strokeWidth={0.6} strokeDasharray="4 2" />
    <rect x={31} y={8} width={13.4} height={10} rx={1.4} fill="url(#pr-black)" stroke={BLACK} strokeWidth={0.9} />
    {/* Пульт и провода */}
    <path d="M -26 -26 Q -44 -26 -44 -4 M -26 -12 Q -38 -12 -40 -4" fill="none" stroke={BLACK} strokeWidth={2} />
    <rect x={-53} y={-5} width={26} height={29} rx={2.4} fill="url(#pr-black)" stroke={BLACK} strokeWidth={1.1} />
    {[-45.4, -35].map((x) => (
      <g key={x}>
        <circle cx={x} cy={0.6} r={3} fill="url(#pr-steel)" stroke="#5b6679" strokeWidth={0.8} />
        <circle cx={x} cy={0.6} r={1.2} fill={hot ? '#ff8a3c' : '#8a94a6'} />
      </g>
    ))}
    <rect x={-50} y={5.6} width={20} height={14} rx={1.4} fill={hot ? '#43210f' : '#232936'} stroke="#0d0f14" strokeWidth={0.7} />
    <text x={-40} y={15.4} textAnchor="middle" fontSize={7} fontWeight={800} fontFamily="system-ui, sans-serif" fill={hot ? '#ffb15c' : '#6c778c'}>{screen}</text>
  </g>
);

const Spring = ({ x }: { x: number }) => (
  <>
    <rect x={x - 2} y={-32} width={4} height={26} fill="#5b6272" />
    {[0, 1, 2, 3, 4, 5, 6].map((i) => (
      <path key={i} d={`M ${x - 4.4} ${-29 + i * 3.5} Q ${x} ${-26.6 + i * 3.5} ${x + 4.4} ${-30 + i * 3.5}`} fill="none" stroke="#c3a98a" strokeWidth={1.9} />
    ))}
  </>
);

const LimeBoard = ({ y, x, label }: { y: number; x: number; label: string }) => (
  <>
    <path d={`M ${-x + 5} ${y - 6} H ${x - 5} L ${x} ${y} H ${-x} Z`} fill="#eceff0" stroke="#5f6670" strokeWidth={0.9} />
    <path d={`M ${-x + 10} ${y - 2} q 4 -4 8 -1 t 8 -1 t 8 1 t 8 -1 t 8 1 t 8 -1 t 6 1`} fill="none" stroke="#59606b" strokeWidth={0.9} />
    <rect x={-x} y={y} width={x * 2} height={7} rx={1} fill="url(#pr-lime)" stroke={LIME} strokeWidth={1.1} />
    <rect x={-x + 2} y={y + 1.2} width={label.length * 2.5 + 3} height={4.6} rx={0.7} fill="#2f5d2c" />
    <text x={-x + 3.6} y={y + 4.8} fontSize={3.7} fontWeight={700} fontFamily="system-ui, sans-serif" fill="#cfee9f">{label}</text>
  </>
);

/** Extraction Point «Василиск»: салатовые плиты на четырёх колоннах с пружинами */
export const BasiliskPressFigure = ({ closed = 0, hot = false, screen = '' }: PressFigureProps) => (
  <g strokeLinejoin="round" strokeLinecap="round" transform="translate(-6 0)">
    <Defs />
    <ellipse cx={3} cy={56} rx={47} ry={4} fill="#1b2430" opacity={0.18} />
    {/* Дальние колонны */}
    {[-27, 27].map((x) => <rect key={x} x={x - 2} y={-36} width={4} height={78} fill="#8c96a7" stroke="#5b6679" strokeWidth={0.7} />)}
    <LimeBoard y={46} x={37} label="Василиск" />
    {/* Цилиндр и основание */}
    <path d="M -33 45 Q -30 36 -16 38 H 16 Q 30 36 33 45 Z" fill="url(#pr-cap)" stroke="#12492a" strokeWidth={1} />
    <path d="M -22 41.4 h 3 M -15 43 h 3 M 12 43 h 3 M 19 41.4 h 3" stroke="#0f3a22" strokeWidth={2.2} />
    <rect x={-12.5} y={-2} width={25} height={43} rx={2} fill="url(#pr-green-x)" stroke="#12492a" strokeWidth={1.1} />
    <path d="M -7.4 6 V 36" stroke="#fff" strokeWidth={2} opacity={0.32} />
    {/* Колонны спереди */}
    {[-32, 32].map((x) => (
      <g key={x}>
        <rect x={x - 3} y={-4} width={6} height={46} fill="url(#pr-steel-x)" stroke="#5b6679" strokeWidth={0.8} />
        <rect x={x - 5.4} y={39} width={10.8} height={7} rx={1.6} fill="url(#pr-cap)" stroke="#12492a" strokeWidth={0.9} />
        <rect x={x - 4.4} y={36.6} width={8.8} height={3} rx={1} fill="#c6a767" stroke="#7a6232" strokeWidth={0.7} />
        <Spring x={x} />
      </g>
    ))}
    {/* Верхняя плита */}
    <rect x={-22} y={-33} width={44} height={6.4} rx={0.8} fill={hot ? 'url(#pr-hot)' : 'url(#pr-steel)'} stroke="#545e70" strokeWidth={0.9} />
    <Moving y={-11 * closed}>
      <rect x={-6} y={0} width={12} height={14} fill="url(#pr-steel-x)" stroke="#5b6679" strokeWidth={0.8} />
      <LimeBoard y={-4} x={38} label="Василиск" />
      {[-32, 32].map((x) => <rect key={x} x={x - 5.6} y={-8.6} width={11.2} height={4.4} rx={1.4} fill="#a08a52" stroke="#64542a" strokeWidth={0.8} />)}
      <path d="M -20 -15.6 H 20 L 22 -11.6 H -22 Z" fill={hot ? '#ffc79a' : '#e3e8f0'} stroke="#545e70" strokeWidth={0.8} />
      <rect x={-22} y={-11.6} width={44} height={6.6} rx={0.6} fill={hot ? 'url(#pr-hot)' : 'url(#pr-steel)'} stroke="#545e70" strokeWidth={0.9} />
      <Charge y={-15.6} width={38} closed={closed} />
    </Moving>
    <LimeBoard y={-40} x={41} label="Extraction Point" />
    {[[-29, -55], [29, -55], [-34, -50], [34, -50]].map(([x, y]) => (
      <g key={x}>
        <path d={`M ${x - 5.6} ${y} V ${y + 7} Q ${x} ${y + 10} ${x + 5.6} ${y + 7} V ${y} Z`} fill="url(#pr-cap)" stroke="#12492a" strokeWidth={0.9} />
        <ellipse cx={x} cy={y} rx={5.6} ry={2.4} fill="#56bd7c" stroke="#12492a" strokeWidth={0.9} />
      </g>
    ))}
    {/* Пульт */}
    <path d="M 33 26 H 58 Q 58 32 50 33 L 45 37 H 33 Z" fill="url(#pr-cap)" stroke="#12492a" strokeWidth={0.9} />
    <rect x={38} y={0} width={24} height={26} rx={2} fill="url(#pr-black)" stroke={BLACK} strokeWidth={1.1} />
    <circle cx={50} cy={8} r={6.4} fill={hot ? '#43210f' : '#dff3ea'} stroke="#c08a4b" strokeWidth={1.2} />
    <text x={50} y={10.2} textAnchor="middle" fontSize={screen.length > 3 ? 4.4 : 5.4} fontWeight={800} fontFamily="system-ui, sans-serif" fill={hot ? '#ffb15c' : '#2f7a4c'}>{screen || 'EP'}</text>
    <circle cx={45.4} cy={19.6} r={4} fill="#2a2f3a" stroke="#0d0f14" strokeWidth={0.8} />
    <path d="M 45.4 19.6 L 47.6 17" stroke="#c08a4b" strokeWidth={1.1} />
    <circle cx={55.4} cy={19.6} r={2.5} fill={hot ? '#ff8a3c' : '#e8d3b8'} stroke="#c08a4b" strokeWidth={0.9} />
  </g>
);

export const PressFigure = ({ id, ...props }: PressFigureProps & { id: string }) =>
  id === 'press-basilisk' ? <BasiliskPressFigure {...props} /> : <NeoPressFigure {...props} />;
