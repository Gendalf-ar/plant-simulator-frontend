import { memo } from 'react';
import type { FruitForm } from '../../config/seeds/forms';
import type { FruitColor } from '../../config/seeds/genetics';
import { rnd } from './artUtils';
import { getFruitShot, getKind, getPlantFrame } from './plantFrames';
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

/** Растение целиком. Точка 0,0 – место, где стебель выходит из земли */
export const PlantFigure = memo(({ diseases = [], animated = false, ...look }: PlantFigureProps) => {
  const { base, scale, layers } = getPlantFrame(look);
  const points = LEAF_POINTS[base] ?? [];
  // На ростке пятна и насекомые мельче
  const size = look.stage === 'sprout' ? 0.55 : 1;
  const sways = animated && (look.health ?? 100) > 0 && look.stage !== 'seed' && getKind(look.variety) !== 'cactus';
  return (
    <g className={sways ? 'art-sway-slow' : undefined}>
      <g transform={`scale(${scale.toFixed(3)})`} style={(look.health ?? 100) <= 0 ? { filter: 'sepia(0.9) saturate(0.7) brightness(0.62)' } : undefined}>
        {layers.map((layer) => <Shot key={layer.name} {...layer} />)}
        {diseases.includes('phytophthora') && <Spots points={points} size={2.6 * size} />}
        {diseases.includes('aphids') && <Aphids points={points.slice(0, 6)} size={size} />}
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
