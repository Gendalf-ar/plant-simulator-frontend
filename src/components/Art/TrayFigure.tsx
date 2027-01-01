import { findStrain } from '../../config/seeds/registry';
import { TRAY_SLOTS } from '../../utils/sprouting';
import type { TrayWater } from '../../utils/sprouting';
import { SeedShape } from './SeedShape';

interface TrayFigureProps {
  seeds: { id: string; strainId: string; done: number }[];
  water: TrayWater;
}

const PLACES = [[-58, 2, -14], [2, 12, 8], [60, 0, 20]];
/** Корешок в полную длину. Штрих открывает его понемногу */
const ROOT = 'M 0 0 C 3 9 -7 15 -2 24 C 2 32 11 31 13 39';
const ROOT_LENGTH = 46;
const HAIRS = [[-4, 15, -11, 18], [-3, 20, -10, 25], [0, 27, -6, 32], [5, 32, 2, 39], [-1, 12, 6, 14], [-2, 22, 6, 22], [9, 33, 15, 31]];

/** Семя крупно. Сначала набухает, потом кожура лопается и выходит корешок */
const SoakedSeed = ({ strainId, done, x, y, turn }: { strainId: string; done: number; x: number; y: number; turn: number }) => {
  const swell = 1 + 0.16 * Math.min(1, done / 0.35);
  const grown = Math.max(0, Math.min(1, (done - 0.35) / 0.65));
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn})`}>
      <ellipse cx={1.5} cy={7} rx={16} ry={9} fill="#5b6b73" opacity={0.22} />
      {grown > 0 && (
        <g fill="none" strokeLinecap="round">
          <path d={ROOT} stroke="#8f8a76" strokeWidth={6.4} opacity={0.35} transform="translate(1.4 1.8)" strokeDasharray={ROOT_LENGTH} strokeDashoffset={ROOT_LENGTH * (1 - grown)} />
          <path d={ROOT} stroke="#d9cfb0" strokeWidth={5.6} strokeDasharray={ROOT_LENGTH} strokeDashoffset={ROOT_LENGTH * (1 - grown)} />
          <path d={ROOT} stroke="#fffdf3" strokeWidth={3.8} strokeDasharray={ROOT_LENGTH} strokeDashoffset={ROOT_LENGTH * (1 - grown)} />
          <g stroke="#fffdf3" strokeWidth={0.9} opacity={Math.max(0, (grown - 0.75) * 4)}>{HAIRS.map(([a, b, c, d]) => <path key={`${a}${b}`} d={`M ${a} ${b} L ${c} ${d}`} />)}</g>
        </g>
      )}
      <g transform={`translate(0 -5) scale(${swell})`}><SeedShape variety={findStrain(strainId)?.category} /></g>
    </g>
  );
};

/** Блюдце с салфеткой сверху. Сухая салфетка белая, мокрая темнее и блестит */
export const TrayFigure = ({ seeds, water }: TrayFigureProps) => {
  const isWet = water !== 'dry';
  return (
    <svg viewBox="-130 -66 260 142" className="mx-auto w-full max-w-xs" role="img" aria-label={`Блюдце: семян ${seeds.length} из ${TRAY_SLOTS}`}>
      <defs>
        <radialGradient id="tray-plate" cx="42%" cy="32%" r="75%"><stop offset="0" stopColor="#ffffff" /><stop offset="0.7" stopColor="#e6edf1" /><stop offset="1" stopColor="#b9c7cf" /></radialGradient>
        <radialGradient id="tray-water" cx="38%" cy="30%" r="80%"><stop offset="0" stopColor="#d6f1fb" /><stop offset="1" stopColor="#7fc0dc" /></radialGradient>
      </defs>
      <ellipse cx={0} cy={18} rx={124} ry={54} fill="#26332b" opacity={0.18} />
      <ellipse cx={0} cy={6} rx={122} ry={58} fill="url(#tray-plate)" stroke="#9fb0ba" strokeWidth={1.5} />
      <ellipse cx={0} cy={7} rx={104} ry={47} fill="none" stroke="#5aa0b8" strokeWidth={2.4} opacity={0.7} />
      <ellipse cx={0} cy={8} rx={97} ry={43} fill="#cfd9de" />
      <path d="M -84 -14 L -40 -31 L 30 -33 L 82 -19 L 90 16 L 54 41 L -28 45 L -82 31 Z" fill={isWet ? '#dbe7e8' : '#fbfaf5'} stroke={isWet ? '#a9bfc4' : '#d9d6cb'} strokeWidth={1.2} strokeLinejoin="round" />
      <g stroke={isWet ? '#b9cccf' : '#e6e3d9'} strokeWidth={1.1} fill="none"><path d="M -62 -22 L -56 38" /><path d="M -8 -32 L 2 43" /><path d="M 50 -27 L 46 41" /><path d="M -84 10 Q 0 2 88 4" /></g>
      {seeds.map(({ id, strainId, done }, i) => <SoakedSeed key={id} strainId={strainId} done={done} x={PLACES[i][0]} y={PLACES[i][1]} turn={PLACES[i][2]} />)}
      {water === 'soaked' && (
        <g>
          <ellipse cx={0} cy={8} rx={97} ry={43} fill="url(#tray-water)" opacity={0.58} />
          <path d="M -66 -14 Q -34 -27 4 -26" stroke="#fff" strokeWidth={4} strokeLinecap="round" fill="none" opacity={0.75} />
          {[[-30, 20], [34, 24], [-12, -8], [72, 8]].map(([x, y]) => <circle key={x} cx={x} cy={y} r={2.6} fill="#fff" fillOpacity={0.35} stroke="#fff" strokeWidth={0.8} />)}
        </g>
      )}
      {water === 'damp' && <g fill="#ffffff" opacity={0.8}>{[[-72, 14], [-34, 32], [26, -20], [34, 33], [78, 17]].map(([x, y]) => <ellipse key={x} cx={x} cy={y} rx={4.2} ry={1.7} />)}</g>}
    </svg>
  );
};
