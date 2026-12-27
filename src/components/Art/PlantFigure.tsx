import { memo } from 'react';
import type { FruitForm } from '../../config/seeds/forms';
import type { FruitColor } from '../../config/seeds/genetics';
import { rnd } from './artUtils';
import { getFruitShot, getKind, getPlantFrame, getSpread } from './plantFrames';
import type { PlantLook } from './plantFrames';
import { LEAF_POINTS, PLANT_SHOTS } from './plantShots';

export interface PlantFigureProps extends PlantLook {
  diseases?: string[];
  animated?: boolean;
}

/** Снимок объёмной модели. 0,0 – место, где стебель выходит из земли */
const Shot = ({ name, opacity }: { name: string; opacity: number }) => {
  const box = PLANT_SHOTS[name];
  if (!box) return null;
  const [x, y, width, height] = box;
  return <image href={`/images/plants/real/${name}.webp`} x={x} y={y} width={width} height={height} opacity={opacity} preserveAspectRatio="none" />;
};

/** Бурые пятна фитофторы на листьях */
const Spots = ({ points, size }: { points: [number, number][]; size: number }) => (
  <g>
    {points.map(([x, y], i) => {
      const r = size * (0.8 + rnd(i + 3) * 0.7);
      return (
        <g key={i} transform={`translate(${x} ${y}) rotate(${rnd(i) * 180})`}>
          <ellipse rx={r * 1.35} ry={r * 0.95} fill="#a58a34" opacity={0.6} />
          <ellipse rx={r} ry={r * 0.68} fill="#4a2d17" opacity={0.88} />
          <ellipse cx={r * 0.15} cy={-r * 0.08} rx={r * 0.45} ry={r * 0.28} fill="#7b5a3a" opacity={0.8} />
        </g>
      );
    })}
  </g>
);

/** Колонии тли: мелкие светло-зелёные насекомые */
const Aphids = ({ points, size }: { points: [number, number][]; size: number }) => (
  <g>
    {points.flatMap(([x, y], i) => Array.from({ length: 3 }, (_, k) => {
      const n = i * 3 + k;
      return (
        <g key={n} transform={`translate(${x + (rnd(n) - 0.5) * 8 * size} ${y + (rnd(n + 40) - 0.5) * 6 * size}) rotate(${rnd(n + 80) * 360}) scale(${size * (0.75 + rnd(n + 9) * 0.4)})`}>
          <g className="art-crawl" style={{ animationDelay: `${-rnd(n) * 5}s` }}>
            <path d="M -1.6 1.9 L -0.8 0 L -1.6 -1.9 M 0 2.2 L 0 -2.2 M 1.8 1.9 L 0.9 0 L 1.8 -1.9" stroke="#4e5a1e" strokeWidth={0.32} fill="none" />
            <ellipse rx={2.1} ry={1.4} fill="#c3d95c" />
            <ellipse cx={-0.4} cy={-0.45} rx={1} ry={0.5} fill="#eef6bd" opacity={0.8} />
            <circle cx={2} r={0.75} fill="#93a838" />
          </g>
        </g>
      );
    }))}
  </g>
);

/** Верёвочки от веток к краю горшка */
const Ties = ({ base }: { base: string }) => {
  const [, top, width] = PLANT_SHOTS[base] ?? [0, -60, 60, 60];
  return (
    <g fill="none" strokeLinecap="round">
      {[[-1, 0.4, 0.5], [1, 0.4, 0.44], [-1, 0.26, 0.72], [1, 0.27, 0.68]].map(([side, x, y]) => {
        const from = `${side * x * width} ${top * y}`;
        const line = `M ${from} L ${side * 24} 1`;
        return (
          <g key={`${side}${x}`}>
            <path d={line} stroke="#5d4526" strokeWidth={1.7} />
            <path d={line} stroke="#e2c48d" strokeWidth={1} strokeDasharray="2 1.1" />
            <circle cx={side * x * width} cy={top * y} r={1.9} fill="#e2c48d" stroke="#5d4526" strokeWidth={0.6} />
          </g>
        );
      })}
    </g>
  );
};

/** Пасынки: молодые светлые побеги у стебля */
const SideShoots = ({ base, count }: { base: string; count: number }) => {
  const top = PLANT_SHOTS[base]?.[1] ?? -60;
  return (
    <g>
      {[[1, 0.2], [-1, 0.36], [1, 0.5]].slice(0, count).map(([side, y]) => (
        <g key={y} transform={`translate(${side * 1.5} ${top * y}) scale(${side * 1.7} 1.7) rotate(-38)`} stroke="#3f6a14" strokeWidth={0.6} fill="#cdf06a">
          <path d="M 0 0 Q 6 -1.4 13 0" fill="none" stroke="#7fae35" strokeWidth={1.7} strokeLinecap="round" />
          <path d="M 6 -0.6 Q 6 -6 11 -7.6 Q 11.4 -2.6 7 -0.5 Z" />
          <path d="M 7 0 Q 8 5 13 5.6 Q 13 1 8 -0.2 Z" />
          <path d="M 12 0 Q 15 -4.4 21 -2.4 Q 18.4 2.6 12 0 Z" />
        </g>
      ))}
    </g>
  );
};

/** Растение целиком. Точка 0,0 – место, где стебель выходит из земли */
export const PlantFigure = memo(({ diseases = [], animated = false, ...look }: PlantFigureProps) => {
  const { base, scale, layers } = getPlantFrame(look);
  const [wide, high] = getSpread(look);
  const points = LEAF_POINTS[base] ?? [];
  // На ростке пятна и насекомые мельче
  const size = look.stage === 'sprout' ? 0.55 : 1;
  const sways = animated && (look.health ?? 100) > 0 && look.stage !== 'seed' && getKind(look.variety) !== 'cactus';
  return (
    <g className={sways ? 'art-sway-slow' : undefined}>
      <g transform={`scale(${(scale * wide).toFixed(3)} ${(scale * high).toFixed(3)})`} style={(look.health ?? 100) <= 0 ? { filter: 'sepia(0.9) saturate(0.7) brightness(0.62)' } : undefined}>
        {layers.map((layer) => <Shot key={layer.name} {...layer} />)}
        {diseases.includes('phytophthora') && <Spots points={points} size={2.6 * size} />}
        {diseases.includes('aphids') && <Aphids points={points.slice(0, 6)} size={size} />}
        {!!look.shoots && <SideShoots base={base} count={look.shoots} />}
        {look.tied && <Ties base={base} />}
      </g>
    </g>
  );
});

PlantFigure.displayName = 'PlantFigure';

/** Размер большей стороны плода в единицах рисунка */
const FRUIT_SIZE = 48;

/** Один спелый плод сорта, центр в 0,0 */
export const HarvestFruit = ({ variety, color, form }: { variety: string; color?: FruitColor; form?: FruitForm }) => {
  const name = getFruitShot(variety, color, form);
  const [, , width, height] = PLANT_SHOTS[name] ?? [0, 0, 1, 1];
  const k = FRUIT_SIZE / Math.max(width, height);
  return <image href={`/images/plants/real/${name}.webp`} x={(-width * k) / 2} y={(-height * k) / 2} width={width * k} height={height * k} />;
};
