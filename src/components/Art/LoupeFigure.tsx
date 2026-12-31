import { memo } from 'react';
import { getStrainLook } from '../../config/seeds/look';
import type { FruitColor } from '../../config/seeds/genetics';
import type { Grain } from '../../utils/ripeness';
import { ink, mix, rnd } from './artUtils';

type Kind = 'drop' | 'oil' | 'cell' | 'bump' | 'seed' | 'stripe' | 'flower';

const KINDS: Record<string, Kind> = { weed: 'drop', basil: 'oil', mint: 'oil', tomato: 'cell', pepper: 'cell', cucumber: 'bump', strawberry: 'seed', sunflower: 'stripe', cactus: 'flower' };
const FRUITS: Record<FruitColor, string> = { red: '#d8402f', yellow: '#eeb52f', orange: '#e8822c', purple: '#7a4289', green: '#6fa244', pink: '#e77fa0', white: '#e6e2cc' };
const LEAF = '#5f9a48';

/** Цвета: фон под зёрнами и сами зёрна. Бледные – рано, яркие – пора, тусклые – поздно */
const getPalette = (kind: Kind, fruit: string): { back: string; small: string; full: string; faded: string } => {
  switch (kind) {
    case 'drop': return { back: fruit === FRUITS.purple ? '#6b5190' : LEAF, small: '#b9d6a4', full: '#fff3cf', faded: '#a8854f' };
    case 'oil': return { back: LEAF, small: '#94bf7b', full: '#ffe27a', faded: '#9a8a4a' };
    case 'cell': return { back: mix(fruit, '#5d2a1e', 0.22), small: mix(fruit, '#cfe0a0', 0.72), full: fruit, faded: mix(fruit, '#6b4a3a', 0.6) };
    case 'bump': return { back: '#4f8a3c', small: '#8fbb74', full: '#cdeb9a', faded: '#b7a34f' };
    case 'seed': return { back: '#d23a34', small: '#c9d99a', full: '#ffd65c', faded: '#8a5a34' };
    case 'stripe': return { back: '#5a4327', small: '#ddd6b8', full: '#2c2a2b', faded: '#8b7c69' };
    case 'flower': return { back: '#5d8f57', small: '#a9c98f', full: '#f07ba6', faded: '#a5797a' };
  }
};

const SCALE: Record<Grain, number> = { small: 0.6, full: 1, faded: 0.82 };

/** Одно зёрнышко под лупой с центром в 0,0, полное – около 18 единиц */
const GrainShape = ({ kind, grain, color, seed }: { kind: Kind; grain: Grain; color: string; seed: number }) => {
  const line = ink(color);
  const isFull = grain === 'full';
  const shine = isFull && <ellipse cx={-3} cy={-3.4} rx={2.8} ry={2} fill="#ffffff" opacity={0.9} transform="rotate(-35 -3 -3.4)" />;
  const wrinkle = grain === 'faded' && <path d="M -4.5 -1.5 q 3 2.4 5.5 0.4 M -2 3.2 q 2.6 -1.8 5.4 0.2" fill="none" stroke={line} strokeWidth={1.1} strokeLinecap="round" opacity={0.75} />;
  switch (kind) {
    case 'drop':
      return (
        <>
          <path d="M -1.8 13 L -1.2 4 L 1.2 4 L 1.8 13 Z" fill={mix(color, '#dfeccb', 0.45)} stroke={line} strokeWidth={0.7} />
          <circle r={isFull ? 8 : 7} fill={color} stroke={line} strokeWidth={1.2} />{shine}{wrinkle}
        </>
      );
    case 'oil':
      return <><circle r={8} fill={color} stroke={line} strokeWidth={1.2} />{shine}{wrinkle}</>;
    case 'cell':
      return <><path d="M -9 -4 L -2 -9.5 L 7 -7.5 L 10 1 L 4.5 9 L -5.5 8.5 L -10 2 Z" fill={color} stroke={line} strokeWidth={1.2} strokeLinejoin="round" />{shine}{wrinkle}</>;
    case 'bump':
      return <><circle r={8.5} fill={mix(color, '#4f8a3c', 0.35)} stroke={line} strokeWidth={1} /><circle cx={-0.6} cy={-1} r={4.8} fill={color} />{isFull && <path d="M 0 -3 L 1.4 -12" stroke="#f3f7df" strokeWidth={1.6} strokeLinecap="round" />}{wrinkle}</>;
    case 'seed':
      return <><ellipse rx={8.6} ry={10} fill="#a8242a" opacity={0.55} /><path d="M 0 -7.5 C 5.4 -3 5 6 0 7 C -5 6 -5.4 -3 0 -7.5 Z" fill={color} stroke={line} strokeWidth={1.1} />{shine}{wrinkle}</>;
    case 'stripe':
      return (
        <>
          <path d="M 0 -11 C 7.6 -5 7 7.5 0 9.5 C -7 7.5 -7.6 -5 0 -11 Z" fill={color} stroke={line} strokeWidth={1.1} />
          {isFull && <path d="M -3.4 -4 Q -4.6 2 -2.6 7 M 0 -8 L 0 8 M 3.4 -4 Q 4.6 2 2.6 7" fill="none" stroke="#f4eedc" strokeWidth={1.5} strokeLinecap="round" />}{wrinkle}
        </>
      );
    case 'flower':
      return grain === 'small' ? (
        <path d="M 0 -10 C 6 -4 6 6 0 8 C -6 6 -6 -4 0 -10 Z" fill={color} stroke={line} strokeWidth={1.4} />
      ) : (
        <>
          {[0, 1, 2, 3, 4, 5].map((i) => <ellipse key={i} cy={isFull ? -6.4 : -4.6} rx={isFull ? 3.9 : 2.4} ry={isFull ? 5.6 : 5} fill={color} stroke={line} strokeWidth={0.9} transform={`rotate(${i * 60 + seed * 60})`} />)}
          <circle r={3.2} fill={isFull ? '#ffe27a' : '#8a6a4a'} stroke={line} strokeWidth={0.8} />
        </>
      );
  }
};

/** Где лежат зёрна: подсолнечная спираль заполняет круг ровно, а лёгкий сдвиг убирает узор */
const RADIUS = 88;
const place = (i: number, total: number): [x: number, y: number] => {
  const r = RADIUS * Math.sqrt((i + 0.5) / total);
  const angle = i * 2.39996;
  return [r * Math.cos(angle) + (rnd(i * 3 + 1) - 0.5) * 6, r * Math.sin(angle) + (rnd(i * 3 + 2) - 0.5) * 6];
};

const getColors = (variety: string, strainId?: string) => {
  const kind = KINDS[variety] ?? 'cell';
  return { kind, palette: getPalette(kind, FRUITS[getStrainLook(strainId)?.fruit ?? 'red'] ?? FRUITS.red) };
};

interface LoupeFigureProps { variety: string; strainId?: string; grains: Grain[]; label: string; className?: string }

/** Урожай вблизи: капли смолы, семечки или кожица */
export const LoupeFigure = memo(({ variety, strainId, grains, label, className }: LoupeFigureProps) => {
  const { kind, palette } = getColors(variety, strainId);
  const spots = grains.map((grain, i) => ({ grain, i, at: place(i, grains.length) })).sort((a, b) => a.at[1] - b.at[1]);
  return (
    <svg viewBox="-122 -116 262 258" className={className} role="img" aria-label={label}>
      <defs>
        <clipPath id="loupe-glass"><circle r={102} /></clipPath>
        <radialGradient id="loupe-shade" cx="42%" cy="36%" r="68%"><stop offset="0.55" stopColor="#000" stopOpacity={0} /><stop offset="1" stopColor="#0d1f12" stopOpacity={0.24} /></radialGradient>
      </defs>
      <path d="M 76 82 L 122 128" stroke="#3b2a1c" strokeWidth={25} strokeLinecap="round" />
      <path d="M 78 84 L 121 127" stroke="#a9713d" strokeWidth={19} strokeLinecap="round" />
      <path d="M 82 82 L 118 118" stroke="#d29b62" strokeWidth={4} strokeLinecap="round" />
      <g clipPath="url(#loupe-glass)">
        <circle r={104} fill={palette.back} />
        {/* Ткань листа или плода под зёрнами */}
        {Array.from({ length: 46 }, (_, i) => {
          const [x, y] = [(rnd(i * 5 + 3) - 0.5) * 210, (rnd(i * 5 + 4) - 0.5) * 210];
          return <ellipse key={i} cx={x} cy={y} rx={9 + rnd(i) * 12} ry={5 + rnd(i + 90) * 6} fill={mix(palette.back, i % 2 ? '#ffffff' : '#12220f', 0.13)} opacity={0.6} transform={`rotate(${rnd(i + 40) * 180} ${x} ${y})`} />;
        })}
        {(kind === 'oil' || kind === 'drop') && <path d="M -110 40 Q -20 18 110 -58 M -46 24 Q -40 -40 -66 -110 M 26 -6 Q 52 50 40 112" fill="none" stroke={mix(palette.back, '#eaf5d8', 0.35)} strokeWidth={5} strokeLinecap="round" opacity={0.55} />}
        {spots.map(({ grain, i, at: [x, y] }) => (
          <g key={i} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${((rnd(i + 7) - 0.5) * (kind === 'cell' ? 120 : 36)).toFixed(0)}) scale(${(SCALE[grain] * (0.94 + rnd(i + 60) * 0.14) * 1.34).toFixed(2)})`}>
            <GrainShape kind={kind} grain={grain} color={palette[grain]} seed={rnd(i)} />
          </g>
        ))}
        <circle r={104} fill="url(#loupe-shade)" />
        <path d="M -78 -36 A 86 86 0 0 1 -22 -83" fill="none" stroke="#ffffff" strokeWidth={9} strokeLinecap="round" opacity={0.38} />
      </g>
      <circle r={104} fill="none" stroke="#2f3a34" strokeWidth={13} />
      <circle r={104} fill="none" stroke="#c9a24e" strokeWidth={9} />
      <path d="M -90 -52 A 104 104 0 0 1 -30 -99.6" fill="none" stroke="#f6e3ae" strokeWidth={4} strokeLinecap="round" />
    </svg>
  );
});

/** Одно зёрнышко для подписи под лупой */
export const GrainSample = ({ variety, strainId, grain }: { variety: string; strainId?: string; grain: Grain }) => {
  const { kind, palette } = getColors(variety, strainId);
  return (
    <svg viewBox="-15 -15 30 30" className="mx-auto h-9 w-9 rounded-full" style={{ background: palette.back }} aria-hidden="true">
      <g transform={`scale(${SCALE[grain]})`}><GrainShape kind={kind} grain={grain} color={palette[grain]} seed={0} /></g>
    </svg>
  );
};
