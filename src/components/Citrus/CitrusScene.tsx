import { findCitrus, TUBS } from '../../data/citrus';
import type { CitrusTree } from '../../utils/citrus';
import { describeTree } from '../../utils/citrusText';
import { getPot } from '../Art/artUtils';
import { PotFigure } from '../Art/PotFigure';
import { CitrusFigure } from './CitrusFigure';

/** Насколько каждая кадка меньше своего рисунка: рядом с деревом видно разницу в литрах */
const POT_SCALE = [0.5, 0.58, 0.68, 0.84];

const Pane = ({ x, y, w, h, isCool }: { x: number; y: number; w: number; h: number; isCool: boolean }) => (
  <g>
    <rect x={x} y={y} width={w} height={h} rx={1.5} fill={isCool ? '#f4f6f4' : '#fbf8f1'} />
    <rect x={x + 3} y={y + 3} width={w - 6} height={h - 6} fill="url(#citrus-sky)" />
    <path d={`M${x + 3} ${y + h * 0.72} q${w * 0.2} -9 ${w * 0.42} -2 t${w - 6 - w * 0.42} -3 V${y + h - 3} H${x + 3} Z`} fill={isCool ? '#9fb9a5' : '#93b884'} />
    <path d={`M${x + 3} ${y + h * 0.82} q${w * 0.3} -7 ${w - 6} 1 V${y + h - 3} H${x + 3} Z`} fill={isCool ? '#7d9f88' : '#739f66'} />
    <path d={`M${x + w * 0.2} ${y + 3} L${x + w * 0.42} ${y + 3} L${x + 3} ${y + h * 0.6} V${y + h * 0.3} Z`} fill="#fff" opacity={0.22} />
  </g>
);

/** Дерево у окна тёплой комнаты или на прохладной веранде */
export const CitrusScene = ({ tree }: { tree: CitrusTree }) => {
  const isCool = tree.place === 'cool';
  const k = POT_SCALE[tree.tub];
  const pot = getPot(TUBS[tree.tub].potId);
  const ground = 62 - pot.height * k;
  return (
    <svg viewBox="-120 -138 240 218" className="block w-full rounded-xl" role="img" aria-label={`${findCitrus(tree.kind).name}: ${describeTree(tree).title.toLowerCase()}`}>
      <defs>
        <linearGradient id="citrus-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={isCool ? '#b9cfdd' : '#9fd0ee'} /><stop offset="1" stopColor={isCool ? '#e6edef' : '#e5f4f6'} />
        </linearGradient>
        <linearGradient id="citrus-wall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={isCool ? '#cfd9d8' : '#f1e3c9'} /><stop offset="1" stopColor={isCool ? '#b9c6c6' : '#e5d1ae'} />
        </linearGradient>
        <linearGradient id="citrus-floor" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={isCool ? '#8e9a98' : '#b98a5c'} /><stop offset="1" stopColor={isCool ? '#a9b4b1' : '#cf9f6e'} />
        </linearGradient>
      </defs>
      <rect x={-120} y={-138} width={240} height={218} fill="url(#citrus-wall)" />
      {isCool
        ? [-120, -60, 0, 60].map((x) => <Pane key={x} x={x} y={-130} w={60} h={144} isCool />)
        : [-72, 0].map((x) => <Pane key={x} x={x} y={-122} w={72} h={122} isCool={false} />)}
      {isCool ? (
        <g>
          <rect x={-120} y={14} width={240} height={30} fill="#dde3e0" />
          {Array.from({ length: 13 }, (_, i) => <path key={i} d={`M${-114 + i * 19} 15 V44`} stroke="#b9c3bf" strokeWidth={1} />)}
        </g>
      ) : (
        <g>
          <rect x={-80} y={0} width={160} height={6} rx={2} fill="#fffdf8" />
          <rect x={-80} y={5} width={160} height={2} fill="#000" opacity={0.1} />
          {/* Батарея под окном: здесь тепло */}
          {Array.from({ length: 11 }, (_, i) => <rect key={i} x={-58 + i * 10.8} y={13} width={8.6} height={27} rx={3.4} fill="#faf7f0" stroke="#d6c8ac" strokeWidth={0.7} />)}
          <path d="M-62 17 H62 M-62 36 H62" stroke="#e9dfca" strokeWidth={2.4} />
        </g>
      )}
      <rect x={-120} y={44} width={240} height={36} fill="url(#citrus-floor)" />
      {[52, 64].map((y) => <path key={y} d={`M-120 ${y} H120`} stroke="#000" strokeWidth={0.6} opacity={0.14} />)}
      <rect x={-120} y={41} width={240} height={4} fill={isCool ? '#c6cfcb' : '#fdf6e8'} />
      <g transform={`translate(0 ${ground})`}>
        <g transform={`scale(${k})`}><PotFigure potId={TUBS[tree.tub].potId} moisture={tree.water} /></g>
        <CitrusFigure tree={tree} />
      </g>
    </svg>
  );
};
