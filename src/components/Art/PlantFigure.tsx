import { memo } from 'react';
import type { ReactNode } from 'react';
import { FRUIT_COLORS, getStrainLook } from '../../config/seeds/look';
import type { Habit } from '../../config/seeds/types';
import { OUTLINE, ink, lobedLeaf, mix, rnd, serratedLeaf, smoothLeaf } from './artUtils';

export interface PlantFigureProps {
  variety?: string;
  /** Сорт задаёт цвет плодов и форму куста */
  strainId?: string;
  stage: string;
  /** Прогресс внутри стадии, 0–100 */
  progress: number;
  health?: number;
  water?: number;
  diseases?: string[];
  animated?: boolean;
}

type LeafKind = 'tomato' | 'pepper' | 'cucumber' | 'weed';

interface Spec {
  height: number;
  nodes: number;
  leaf: number;
  color: string;
  stem: string;
}

const SPECS: Record<LeafKind, Spec> = {
  tomato: { height: 116, nodes: 5, leaf: 56, color: '#58a43c', stem: '#5d9a3f' },
  pepper: { height: 98, nodes: 7, leaf: 50, color: '#3f9a45', stem: '#58934a' },
  cucumber: { height: 120, nodes: 5, leaf: 44, color: '#6aae3d', stem: '#79ad4b' },
  weed: { height: 108, nodes: 6, leaf: 50, color: '#4c9a48', stem: '#6d9c50' },
};

/** Во сколько раз куст, листья и пальцы листа отличаются от обычных */
const HABITS: Record<Habit, { height: number; leaf: number; finger: number; nodes: number }> = {
  indica: { height: 0.84, leaf: 1.02, finger: 1.5, nodes: 0 },
  hybrid: { height: 1, leaf: 1, finger: 1, nodes: 0 },
  sativa: { height: 1.1, leaf: 0.98, finger: 0.68, nodes: 1 },
};

const clamp = (v: number) => Math.max(0, Math.min(1, v));

/** Один листочек с тенью и жилкой */
const Blade = ({ len, width, color, teeth = 0 }: { len: number; width: number; color: string; teeth?: number }) => (
  <>
    <path d={teeth ? serratedLeaf(len, width, teeth) : smoothLeaf(len, width)} fill={color} stroke={ink(color)} strokeWidth={1.3} />
    <path d={teeth ? serratedLeaf(len, width * 0.86, teeth, true) : smoothLeaf(len, width * 0.88, true)} fill="#0b2a12" opacity={0.17} />
    <path d={`M 1 0 L ${len * 0.86} 0`} stroke="#e9f7c8" strokeWidth={0.8} opacity={0.5} />
  </>
);

const Petiole = ({ len, stem, width }: { len: number; stem: string; width: number }) => (
  <>
    <path d={`M 0 0 L ${len} 0`} stroke={OUTLINE} strokeWidth={width + 1.5} strokeLinecap="round" />
    <path d={`M 0 0 L ${len} 0`} stroke={stem} strokeWidth={width} strokeLinecap="round" />
  </>
);

/** Целый лист культуры: растёт из 0,0 вправо */
const Leaf = ({ kind, len, color, stem, spots, finger = 1 }: { kind: LeafKind; len: number; color: string; stem: string; spots: boolean; finger?: number }) => {
  let shape: ReactNode;
  let spotAt: [number, number][];

  if (kind === 'tomato') {
    const leaflets: [number, number, number][] = [
      [0.32, -52, 0.3], [0.32, 52, 0.3], [0.58, -44, 0.36], [0.58, 44, 0.36], [0.6, 0, 0.44],
    ];
    spotAt = [[0.74, 0.03], [0.68, -0.14], [0.47, 0.16]];
    shape = (
      <>
        <Petiole len={len * 0.64} stem={stem} width={1.8} />
        {leaflets.map(([x, angle, size], i) => (
          <g key={i} transform={`translate(${len * x} 0) rotate(${angle})`}>
            <Blade len={len * size} width={len * size * 0.36} color={color} teeth={4} />
          </g>
        ))}
      </>
    );
  } else if (kind === 'weed') {
    const fingers: [number, number][] = [[-86, 0.36], [86, 0.36], [-56, 0.6], [56, 0.6], [-27, 0.76], [27, 0.76], [0, 0.84]];
    spotAt = [[0.6, 0.02], [0.5, -0.2], [0.46, 0.22]];
    shape = (
      <>
        <Petiole len={len * 0.18} stem={stem} width={1.4} />
        <g transform={`translate(${len * 0.16} 0)`}>
          {fingers.map(([angle, size], i) => (
            <g key={i} transform={`rotate(${angle})`}>
              <Blade len={len * size} width={len * 0.085 * finger} color={color} teeth={6} />
            </g>
          ))}
        </g>
      </>
    );
  } else if (kind === 'cucumber') {
    const r = len * 0.4;
    spotAt = [[0.55, -0.1], [0.75, 0.12], [0.5, 0.2]];
    shape = (
      <>
        <Petiole len={len * 0.3} stem={stem} width={1.7} />
        <g transform={`translate(${len * 0.26} 0)`}>
          <path d={lobedLeaf(r)} fill={color} stroke={ink(color)} strokeWidth={1.4} />
          {[-58, -28, 0, 28, 58].map((angle) => (
            <path
              key={angle}
              d={`M ${r * 0.12} 0 L ${r * (angle === 0 ? 1.5 : 1.25)} 0`}
              transform={`rotate(${angle})`}
              stroke="#e9f7c8"
              strokeWidth={0.9}
              opacity={0.6}
            />
          ))}
        </g>
      </>
    );
  } else {
    spotAt = [[0.5, -0.06], [0.66, 0.08], [0.82, -0.02]];
    shape = (
      <>
        <Petiole len={len * 0.24} stem={stem} width={1.4} />
        <g transform={`translate(${len * 0.2} 0)`}>
          <Blade len={len * 0.8} width={len * 0.27} color={color} />
        </g>
      </>
    );
  }

  return (
    <>
      {shape}
      {spots && spotAt.map(([x, y], i) => (
        <circle key={i} cx={x * len} cy={y * len} r={len * (0.045 + i * 0.008)} fill="#5a3620" stroke="#c9a24b" strokeWidth={1} opacity={0.9} />
      ))}
    </>
  );
};

const Flower = ({ petals, color, center, size, pointed = false }: { petals: number; color: string; center: string; size: number; pointed?: boolean }) => (
  <g>
    {Array.from({ length: petals }, (_, i) => (
      <path
        key={i}
        d={smoothLeaf(size, size * (pointed ? 0.3 : 0.5))}
        transform={`rotate(${(360 / petals) * i - 90})`}
        fill={color}
        stroke={ink(color)}
        strokeWidth={0.9}
      />
    ))}
    <circle r={size * 0.28} fill={center} stroke={OUTLINE} strokeWidth={0.8} />
  </g>
);

/** По пути к спелости плод оранжевеет, если только он не остаётся зелёным */
const ripen = (ripe: number, green: string, turning: string, final: string) => {
  const middle = final === FRUIT_COLORS.red ? turning : mix(green, final, 0.45);
  return ripe < 0.5 ? mix(green, middle, ripe * 2) : mix(middle, final, ripe * 2 - 1);
};

/** Плод, висящий вниз из точки 0,0. ripe: 0 – зелёный, 1 – спелый. ripeColor – цвет спелого плода, если он отличается от обычного */
const Fruit = ({ kind, ripe, ripeColor }: { kind: LeafKind; ripe: number; ripeColor?: string }) => {
  if (kind === 'tomato') {
    const color = ripen(ripe, '#8fbf4d', '#f0a13a', ripeColor ?? FRUIT_COLORS.red);
    return (
      <>
        <path d="M 0 -6 L 0 2" stroke="#3d7a33" strokeWidth={2} />
        <ellipse cy={11} rx={11} ry={10} fill={color} stroke={ink(color)} strokeWidth={1.4} />
        <path d="M 9.5 8 A 10 9 0 0 1 -5 19 A 13 13 0 0 0 9.5 8" fill="#000" opacity={0.15} />
        <ellipse cx={-4.5} cy={8} rx={2.6} ry={3.2} fill="#fff" opacity={0.55} />
        <g transform="translate(0 2)" fill="#3d7a33" stroke={OUTLINE} strokeWidth={0.8}>
          {[10, 50, 90, 130, 170].map((a) => <path key={a} d={smoothLeaf(6.5, 1.7)} transform={`rotate(${a})`} />)}
        </g>
      </>
    );
  }
  if (kind === 'pepper') {
    const color = ripen(ripe, '#5da63f', '#f2a029', ripeColor ?? FRUIT_COLORS.red);
    return (
      <>
        <path d="M 0 -5 Q 2 -2 0 2" stroke="#3d7a33" strokeWidth={2.6} fill="none" />
        <path d="M -7 2 C -12 12 -8 28 1 35 C 9 28 12 12 7 2 Q 0 -1 -7 2 Z" fill={color} stroke={ink(color)} strokeWidth={1.4} />
        <path d="M 7 4 C 11 13 8 26 1 33 C 5 24 6 13 3 3 Z" fill="#000" opacity={0.16} />
        <path d="M -5.5 8 Q -7.5 15 -4.5 22" stroke="#fff" strokeWidth={2} strokeLinecap="round" fill="none" opacity={0.55} />
        <path d="M -7.5 3 Q 0 -4 7.5 3 Q 0 6 -7.5 3 Z" fill="#3d7a33" stroke={OUTLINE} strokeWidth={1} />
      </>
    );
  }
  return (
    <>
      <path d="M 0 -5 L 0 3" stroke="#5d8f3c" strokeWidth={2.2} />
      <path d="M -5 2 C -9 12 -9 30 -3 39 Q 0 42 3 39 C 9 30 9 12 5 2 Q 0 -1 -5 2 Z" fill={mix('#a9cf5c', ripeColor ?? '#357f33', ripe)} stroke={ink(mix('#a9cf5c', ripeColor ?? '#357f33', ripe))} strokeWidth={1.4} />
      <path d="M -3 6 Q -6 20 -2.5 35 M 2 5 Q 4.5 20 1.5 36" stroke="#dcefa4" strokeWidth={1.1} fill="none" opacity={0.6} />
      {[[-5, 14], [5, 19], [-5, 27], [1, 12], [0, 24], [4, 30]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={0.9} fill="#e9f5c0" />)}
      {ripe < 0.4 && <g transform="translate(0 41)"><Flower petals={5} color="#f7cf3c" center="#e59a1b" size={5} /></g>}
    </>
  );
};

/** Плод кактуса, растёт вверх из 0,0 */
const CactusFruit = ({ ripe, ripeColor = '#cf2f63' }: { ripe: number; ripeColor?: string }) => (
  <>
    <ellipse cy={-8} rx={6} ry={9} fill={mix('#8fbf6a', ripeColor, Math.min(1, ripe * 1.2))} stroke={ink(mix('#8fbf6a', ripeColor, Math.min(1, ripe * 1.2)))} strokeWidth={1.4} />
    <ellipse cy={-15.5} rx={3.6} ry={1.6} fill="#8d2348" stroke="#5e1a34" strokeWidth={0.9} />
    <ellipse cx={-2.2} cy={-9} rx={1.3} ry={3} fill="#fff" opacity={0.5} />
  </>
);

/** Соцветие конопли, растёт вверх из 0,0 */
const Bud = ({ height, width, ripe, leaf, seed, ripeColor = '#8d9a55' }: { height: number; width: number; ripe: number; leaf: string; seed: number; ripeColor?: string }) => {
  const rows = Math.max(3, Math.round(height / 7));
  const base = mix('#9ac65a', ripeColor, ripe);
  const hair = mix('#fff3d6', '#dd7a22', ripe);
  const items: ReactNode[] = [];
  for (let r = 0; r < rows; r++) {
    const t = r / rows;
    const w = width * (1 - t * 0.68);
    const y = -height * t;
    for (const side of [-1, 1, 0]) {
      const i = r * 3 + side + 1 + seed * 50;
      items.push(
        <g key={`${r}${side}`} transform={`translate(${side * w * 0.42} ${y - (side === 0 ? 2 : 0)}) rotate(${-90 + side * 38})`}>
          <path d={smoothLeaf(w * 0.95 + 3, w * 0.42)} fill={mix(base, r % 2 ? '#c9dd92' : '#6f9c56', 0.25)} stroke={ink(mix(base, r % 2 ? '#c9dd92' : '#6f9c56', 0.25))} strokeWidth={1} />
          <path d={`M ${w * 0.5} 0 q 4 ${rnd(i) * 8 - 4} 8 ${rnd(i + 9) * 8 - 4}`} stroke={hair} strokeWidth={1.2} fill="none" strokeLinecap="round" />
          <circle cx={w * 0.35} cy={rnd(i + 3) * 3 - 1.5} r={0.8} fill="#fff" opacity={0.4 + ripe * 0.5} />
        </g>,
      );
    }
  }
  return (
    <>
      {[-1, 1].map((s) => (
        <g key={s} transform={`rotate(${-90 + s * 62})`}>
          <Blade len={width * 1.9} width={width * 0.24} color={leaf} teeth={5} />
        </g>
      ))}
      {items}
    </>
  );
};

const Aphids = ({ height, spread }: { height: number; spread: number }) => (
  <g>
    {Array.from({ length: 9 }, (_, i) => (
      <g key={i} transform={`translate(${(rnd(i + 5) - 0.5) * spread} ${-height * (0.25 + rnd(i + 25) * 0.65)})`}>
        <g className="art-crawl" style={{ animationDelay: `${-rnd(i) * 5}s` }}>
          <path d="M -3 2.5 L -2 0 M 0 3 L 0 0 M 3 2.5 L 2 0" stroke={OUTLINE} strokeWidth={0.7} />
          <ellipse rx={3.2} ry={2.1} fill="#d8e86a" stroke={OUTLINE} strokeWidth={0.8} />
          <circle cx={3} cy={-0.5} r={1.2} fill="#a9bd3d" stroke={OUTLINE} strokeWidth={0.6} />
        </g>
      </g>
    ))}
  </g>
);

const SeedStage = ({ progress, color, cactus }: { progress: number; color: string; cactus: boolean }) => {
  const root = clamp((progress - 65) / 35);
  return (
    <g>
      <path d="M -17 2 Q -9 -10 0 -10 Q 10 -10 17 2 Q 0 7 -17 2 Z" fill="#74502f" stroke={OUTLINE} strokeWidth={1.5} />
      {[[-8, -2], [6, -4], [10, 1], [-2, 1]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={1.3} fill="#a07a50" />)}
      <g transform="translate(0 -10) rotate(-18)">
        <ellipse rx={7} ry={4.8} fill={cactus ? '#5b4636' : '#e6c48b'} stroke={OUTLINE} strokeWidth={1.4} />
        <ellipse cx={-2.4} cy={-1.6} rx={2.2} ry={1.1} fill="#fff" opacity={0.6} />
        {progress > 40 && <path d="M -1 -4.6 L 1.5 -1 L -0.5 1.2" stroke={OUTLINE} strokeWidth={1} fill="none" />}
      </g>
      {root > 0 && <path d={`M 2 -13 q 1 ${-root * 11} 7 ${-root * 7}`} stroke={color} strokeWidth={3} strokeLinecap="round" fill="none" />}
    </g>
  );
};

const SproutStage = ({ kind, p, color, stem, droop }: { kind: LeafKind; p: number; color: string; stem: string; droop: number }) => {
  const h = 16 + p * 24;
  return (
    <g>
      <path d={`M 0 1 Q -3 ${-h / 2} 0 ${-h}`} stroke={OUTLINE} strokeWidth={5} fill="none" />
      <path d={`M 0 1 Q -3 ${-h / 2} 0 ${-h}`} stroke={stem} strokeWidth={2.8} fill="none" />
      {[1, -1].map((side) => (
        <g key={side} transform={`translate(0 ${-h}) scale(${side} 1) rotate(${-18 + droop})`}>
          <Blade len={14 + p * 8} width={5.5 + p * 2.5} color={mix(color, '#b6dd76', 0.35)} />
        </g>
      ))}
      {/* Первые настоящие листья */}
      {p > 0.35 && [1, -1].map((side) => (
        <g key={side} transform={`translate(0 ${-h}) scale(${side} 1) rotate(${-58 + droop})`}>
          <Leaf kind={kind} len={12 + p * 16} color={color} stem={stem} spots={false} />
        </g>
      ))}
    </g>
  );
};

const CactusArm = ({ side, y, reach, up, w, color, dark }: { side: number; y: number; reach: number; up: number; w: number; color: string; dark: string }) => {
  const x = side * (w + reach);
  const d = `M 0 ${y} L ${side * (w + reach * 0.5)} ${y} Q ${x} ${y} ${x} ${y - 10} L ${x} ${y - up}`;
  return (
    <g fill="none" strokeLinecap="round">
      <path d={d} stroke={OUTLINE} strokeWidth={18.5} />
      <path d={d} stroke={color} strokeWidth={15.5} />
      <path d={d} stroke={dark} strokeWidth={1.4} />
    </g>
  );
};

const Cactus = ({ stage, p, health, water, spots, flower = '#f07bb0' }: { stage: string; p: number; health: number; water: number; spots: boolean; flower?: string }) => {
  const size = stage === 'sprout' ? 0.16 + p * 0.14 : stage === 'vegetative' ? 0.34 + p * 0.66 : 1;
  const sick = health < 60 ? (60 - health) / 60 : 0;
  const color = mix('#4f9d5d', '#c9b04a', sick * 0.8);
  const dark = mix(color, '#12321f', 0.32);
  // Без воды кактус худеет
  const w = (8 + 13 * size) * (water < 40 ? 0.8 + water / 200 : 1);
  const h = Math.max(92 * size, w * 1.25);
  const arms = size > 0.55 ? Math.min(1, (size - 0.55) / 0.4) : 0;
  const tops: [number, number][] = [[0, -h]];
  if (arms > 0.6) {
    tops.push([-(w + 13), -h * 0.36 - 16 * arms - 16], [w + 14, -h * 0.5 - 12 * arms - 16]);
  }
  const spines: ReactNode[] = [];
  for (let y = 9; y < h - 5; y += 11) {
    for (const x of [-0.62, 0, 0.62]) {
      spines.push(<path key={`${y}${x}`} d="M -3 -2.5 L 3 2.5 M 3 -2.5 L -3 2.5" transform={`translate(${x * w} ${-y - (x === 0 ? 4 : 0)})`} />);
    }
  }
  return (
    <g>
      {arms > 0 && <CactusArm side={-1} y={-h * 0.36} reach={13} up={8 + 16 * arms} w={w} color={color} dark={dark} />}
      {arms > 0 && <CactusArm side={1} y={-h * 0.5} reach={14} up={8 + 12 * arms} w={w} color={color} dark={dark} />}
      <path
        d={`M ${-w * 0.92} 1 L ${-w} ${-h + w} A ${w} ${w} 0 0 1 ${w} ${-h + w} L ${w * 0.92} 1 Q 0 5 ${-w * 0.92} 1 Z`}
        fill={color}
        stroke={ink(color)}
        strokeWidth={1.8}
      />
      <path
        d={`M ${w * 0.4} 2 L ${w * 0.45} ${-h + w * 0.5} Q ${w * 0.9} ${-h + w * 0.8} ${w * 0.94} ${-h + w} L ${w * 0.86} 1 Z`}
        fill="#0b2a12"
        opacity={0.18}
      />
      <g stroke={dark} strokeWidth={1.3} fill="none">
        <path d={`M ${-w * 0.35} 1 L ${-w * 0.35} ${-h + w * 0.35}`} />
        <path d={`M ${w * 0.35} 1 L ${w * 0.35} ${-h + w * 0.35}`} />
      </g>
      <g stroke="#f6efd2" strokeWidth={1} strokeLinecap="round">{spines}</g>
      {spots && [[-0.4, 0.3], [0.45, 0.5], [-0.1, 0.7]].map(([x, y], i) => (
        <circle key={i} cx={x * w} cy={-y * h} r={4} fill="#5a3620" stroke="#c9a24b" strokeWidth={1} />
      ))}
      {stage === 'flowering' && tops.slice(0, 1 + Math.floor(p * 2.9)).map(([x, y], i) => (
        <g key={i} transform={`translate(${x} ${y - 2}) scale(${0.65 + p * 0.45})`}>
          <Flower petals={9} color={flower} center="#f9d75b" size={i === 0 ? 15 : 11} pointed />
        </g>
      ))}
      {stage === 'fruiting' && tops.flatMap(([x, y], i) => [-1, 1].map((s) => (
        <g
          key={`${i}${s}`}
          transform={`translate(${x + s * (i === 0 ? 8 : 4)} ${y + 2}) rotate(${s * 20}) scale(${(i === 0 ? 1 : 0.75) * (0.6 + p * 0.4)})`}
        >
          <CactusFruit ripe={p} ripeColor={flower} />
        </g>
      )))}
    </g>
  );
};

/** Растение целиком. Точка 0,0 – место, где стебель выходит из земли */
export const PlantFigure = memo(({
  variety = 'tomato',
  strainId,
  stage,
  progress,
  health = 100,
  water = 100,
  diseases = [],
  animated = false,
}: PlantFigureProps) => {
  const p = clamp(progress / 100);
  const spots = diseases.includes('phytophthora');
  const aphids = diseases.includes('aphids');
  const isCactus = variety === 'cactus';
  const kind: LeafKind = variety in SPECS ? (variety as LeafKind) : 'tomato';
  const look = getStrainLook(strainId);
  const habit = HABITS[look?.habit ?? 'hybrid'];
  const base = SPECS[kind];
  const spec = { ...base, height: base.height * habit.height, leaf: base.leaf * habit.leaf, nodes: base.nodes + habit.nodes };

  // Слабое растение желтеет, сухое – буреет и опускает листья
  const sick = health < 60 ? (60 - health) / 60 : 0;
  const thirst = water < 40 ? (40 - water) / 40 : 0;
  const color = mix(mix(spec.color, '#dcc04a', sick * 0.85), '#a58a4c', thirst * 0.4);
  const stem = mix(spec.stem, '#a08a4a', Math.max(sick, thirst) * 0.5);
  const droop = thirst * 52 + sick * 16;
  const sway = animated ? 'art-sway' : undefined;

  if (stage === 'seed') return <SeedStage progress={progress} color={spec.stem} cactus={isCactus} />;
  if (isCactus) {
    return (
      <g>
        <Cactus stage={stage} p={p} health={health} water={water} spots={spots} flower={look?.color} />
        {aphids && <Aphids height={80} spread={36} />}
      </g>
    );
  }
  if (stage === 'sprout') {
    return <g className={sway}><SproutStage kind={kind} p={p} color={color} stem={stem} droop={droop} /></g>;
  }

  const grown = stage === 'vegetative' ? 0.36 + p * 0.64 : 1;
  const height = spec.height * grown;
  const nodes = Math.max(3, Math.round(spec.nodes * (0.4 + 0.6 * grown)));
  const bend = kind === 'cucumber' ? 7 : 3;
  const at = (t: number): [number, number] => [Math.sin(t * Math.PI * (kind === 'cucumber' ? 3 : 1.4)) * bend, -height * t];
  const stemPath = `M ${Array.from({ length: 15 }, (_, i) => at(i / 14).map((v) => v.toFixed(1)).join(' ')).join(' L ')}`;

  const leaves: { key: string; front: boolean; node: ReactNode }[] = [];
  for (let i = 0; i < nodes; i++) {
    const t = 0.2 + (0.8 * i) / (nodes - 1);
    const [x, y] = at(t);
    for (const side of [1, -1]) {
      const r = rnd(i * 2 + (side > 0 ? 1 : 2) + nodes);
      const len = spec.leaf * (0.55 + 0.45 * grown) * (1 - t * (kind === 'weed' ? 0.5 : 0.36)) * (0.9 + r * 0.2);
      const angle = -6 + t * 54 + r * 14;
      const front = (i + (side > 0 ? 0 : 1)) % 2 === 0;
      leaves.push({
        key: `${i}${side}`,
        front,
        node: (
          <g transform={`translate(${x.toFixed(1)} ${(y + (front ? 0 : 5)).toFixed(1)}) scale(${side} 1) rotate(${(-angle + droop).toFixed(1)})`}>
            <g className={sway} style={animated ? { animationDelay: `${(-r * 5).toFixed(2)}s` } : undefined}>
              <Leaf kind={kind} len={len} finger={habit.finger} color={front ? color : mix(color, '#123a1b', 0.24)} stem={stem} spots={spots && (i + side) % 2 === 0} />
            </g>
          </g>
        ),
      });
    }
  }

  const anchors = [0.5, 0.34, 0.68, 0.42, 0.82, 0.58].map((t, i) => {
    const [x, y] = at(t);
    return { x: x + (i % 2 ? -1 : 1) * (13 + rnd(i + 7) * 15), y: y + 2, i };
  });

  const buds = kind === 'weed' && (stage === 'flowering' || stage === 'fruiting');
  const budRipe = stage === 'fruiting' ? p : 0;
  const budScale = stage === 'fruiting' ? 1 + p * 0.15 : 0.45 + p * 0.55;

  return (
    <g className={animated ? 'art-sway-slow' : undefined} strokeLinejoin="round">
      {kind === 'cucumber' && (
        <g strokeLinecap="round">
          <path d={`M 0 2 L 0 ${-spec.height - 12}`} stroke={OUTLINE} strokeWidth={5.5} />
          <path d={`M 0 2 L 0 ${-spec.height - 12}`} stroke="#c39a62" strokeWidth={3} />
        </g>
      )}
      {leaves.filter((l) => !l.front).map((l) => <g key={l.key}>{l.node}</g>)}
      <path d={stemPath} stroke={OUTLINE} strokeWidth={4 + grown * 3.4} fill="none" strokeLinecap="round" />
      <path d={stemPath} stroke={stem} strokeWidth={2 + grown * 3} fill="none" strokeLinecap="round" />
      {leaves.filter((l) => l.front).map((l) => <g key={l.key}>{l.node}</g>)}

      {kind === 'cucumber' && grown > 0.6 && (
        <path d={`M 4 ${-height * 0.75} q 16 -8 14 -16 q -2 -6 -6 -2 q -2 5 4 5`} stroke={stem} strokeWidth={1.6} fill="none" />
      )}

      {buds && (
        <>
          {[0.82, 0.64, 0.46].flatMap((t, i) => [1, -1].map((side) => {
            const [x, y] = at(t);
            return (
              <g key={`${i}${side}`} transform={`translate(${x + side * (12 + i * 8)} ${y + 2}) rotate(${side * (10 + i * 5)}) scale(${budScale})`}>
                <Bud height={24 - i * 2} width={10} ripe={budRipe} leaf={color} seed={i * 2 + side} ripeColor={look?.color} />
              </g>
            );
          }))}
          <g transform={`translate(${at(1)[0]} ${-height + 12}) scale(${budScale})`}>
            <Bud height={42} width={15} ripe={budRipe} leaf={color} seed={9} ripeColor={look?.color} />
          </g>
        </>
      )}

      {kind !== 'weed' && stage === 'flowering' && anchors.slice(0, 2 + Math.round(p * 4)).map(({ x, y, i }) => (
        <g key={i} transform={`translate(${x} ${y}) rotate(${rnd(i) * 40 - 20}) scale(${0.75 + p * 0.3})`}>
          {kind === 'pepper'
            ? <Flower petals={6} color="#ffffff" center="#b9cf5a" size={8.5} />
            : <Flower petals={5} color="#f9d23f" center="#e8921c" size={kind === 'tomato' ? 9 : 10} pointed={kind === 'tomato'} />}
        </g>
      ))}
      {kind !== 'weed' && stage === 'fruiting' && anchors.slice(0, kind === 'cucumber' ? 5 : 6).map(({ x, y, i }) => (
        <g key={i} transform={`translate(${x} ${y - 4}) scale(${(kind === 'tomato' ? 0.95 : 0.85) * (0.55 + 0.45 * clamp(p * 1.6))})`}>
          <g className={sway} style={animated ? { animationDelay: `${-i * 0.7}s` } : undefined}>
            <Fruit kind={kind} ripe={clamp(p * 1.35 - rnd(i + 3) * 0.35)} ripeColor={look?.color} />
          </g>
        </g>
      ))}
      {aphids && <Aphids height={height} spread={62} />}
    </g>
  );
});

PlantFigure.displayName = 'PlantFigure';

/** Один спелый плод сорта, центр примерно в 0,0 */
export const HarvestFruit = ({ variety, color }: { variety: string; color?: string }) => {
  if (variety === 'weed') return <g transform="translate(0 21) scale(0.88)"><Bud height={44} width={15} ripe={0.9} leaf="#4c9a48" seed={3} ripeColor={color} /></g>;
  if (variety === 'cactus') return <g transform="translate(0 13) scale(1.5)"><CactusFruit ripe={1} ripeColor={color} /></g>;
  const kind: LeafKind = variety in SPECS ? (variety as LeafKind) : 'tomato';
  return <g transform={`translate(0 ${kind === 'tomato' ? -11 : -18})`}><Fruit kind={kind} ripe={1} ripeColor={color} /></g>;
};
