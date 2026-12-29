import { memo } from 'react';
import type { FruitForm } from '../../config/seeds/forms';
import type { FruitColor } from '../../config/seeds/genetics';
import { rnd } from './artUtils';
import { getFruitShot, getKind, getPlantFrame, getSpread } from './plantFrames';
import type { PlantLook } from './plantFrames';
import { LEAF_POINTS, PLANT_SHOTS } from './plantShots';

export interface PlantFigureProps extends PlantLook {
  diseases?: string[];
  /** По листьям ползают божьи коровки */
  hasLadybugs?: boolean;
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

/** Мучнистая роса: белый налёт пятнами */
const Mildew = ({ points, size }: { points: [number, number][]; size: number }) => (
  <g fill="#fbfcf6">
    {points.flatMap(([x, y], i) => Array.from({ length: 4 }, (_, k) => {
      const n = i * 4 + k + 200;
      const r = size * (1.6 + rnd(n) * 2.2);
      return <ellipse key={n} cx={x + (rnd(n + 1) - 0.5) * 9 * size} cy={y + (rnd(n + 2) - 0.5) * 6 * size} rx={r * 1.3} ry={r * 0.8} opacity={0.42 + rnd(n + 3) * 0.35} />;
    }))}
  </g>
);

/** Паутинный клещ: светлые проколы, нити между листьями и рыжие точки */
const Mites = ({ points, size }: { points: [number, number][]; size: number }) => (
  <g>
    {points.flatMap(([x, y], i) => Array.from({ length: 7 }, (_, k) => {
      const n = i * 7 + k + 400;
      return <circle key={n} cx={x + (rnd(n) - 0.5) * 11 * size} cy={y + (rnd(n + 1) - 0.5) * 7 * size} r={size * (0.45 + rnd(n + 2) * 0.35)} fill={k < 2 ? '#c4481f' : '#f2eeb0'} opacity={0.95} />;
    }))}
    <g fill="none" stroke="#fff" strokeWidth={0.55 * size} opacity={0.75}>
      {points.slice(1).map(([x, y], i) => {
        const [fromX, fromY] = points[i];
        return Math.hypot(x - fromX, y - fromY) < 60 && [0, 4, 8].map((d) => (
          <path key={`${i}-${d}`} d={`M ${fromX} ${fromY - d * size} Q ${(fromX + x) / 2} ${(fromY + y) / 2 + d * size} ${x} ${y + (d - 4) * size}`} />
        ));
      })}
    </g>
  </g>
);

/** Белокрылка: белые мушки на листьях и рядом с ними */
const Whiteflies = ({ points, size }: { points: [number, number][]; size: number }) => (
  <g>
    {points.flatMap(([x, y], i) => Array.from({ length: 2 }, (_, k) => {
      const n = i * 2 + k + 600;
      return (
        <g key={n} transform={`translate(${x + (rnd(n) - 0.5) * 16 * size} ${y - rnd(n + 1) * 9 * size}) rotate(${rnd(n + 2) * 80 - 40}) scale(${size * (0.8 + rnd(n + 3) * 0.4)})`}>
          <g className="art-crawl" style={{ animationDelay: `${-rnd(n) * 5}s` }}>
            <path d="M 0 -1.6 Q -3.6 0 -2.6 3.2 Q -0.6 3.2 0 0.4 Q 0.6 3.2 2.6 3.2 Q 3.6 0 0 -1.6 Z" fill="#fff" stroke="#8d9a86" strokeWidth={0.4} />
            <circle cy={-1.6} r={0.9} fill="#e6d27a" stroke="#8a7a3a" strokeWidth={0.25} />
          </g>
        </g>
      );
    }))}
  </g>
);

/** Божьи коровки на листьях, пока они в саду */
const Ladybugs = ({ points, size }: { points: [number, number][]; size: number }) => (
  <g>
    {points.filter((_, i) => i % 3 === 1).slice(0, 3).map(([x, y], i) => (
      <g key={i} transform={`translate(${x} ${y}) rotate(${rnd(i + 800) * 360}) scale(${size * 1.25})`}>
        <g className="art-crawl" style={{ animationDelay: `${-i * 1.7}s` }}>
          <circle cx={3.1} r={1.5} fill="#1d1a18" />
          <ellipse rx={3.4} ry={2.9} fill="#d9301c" stroke="#5a120a" strokeWidth={0.4} />
          <path d="M -3.4 0 H 3" stroke="#1d1a18" strokeWidth={0.5} />
          {[[1.2, 1.3], [1.2, -1.3], [-1.2, 1.5], [-1.2, -1.5]].map(([cx, cy]) => <circle key={`${cx}${cy}`} cx={cx} cy={cy} r={0.65} fill="#1d1a18" />)}
          <ellipse cx={0.6} cy={-1.1} rx={1.3} ry={0.5} fill="#fff" opacity={0.35} />
        </g>
      </g>
    ))}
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

/** Бамбуковая шпалера за огурцом: две стойки, перекладины и верёвочные петли */
const Trellis = ({ base }: { base: string }) => {
  const [, top, width] = PLANT_SHOTS[base] ?? [0, -60, 60, 60];
  const side = Math.min(20, width * 0.24);
  const height = top - 6;
  const bars = [0.24, 0.5, 0.76].map((y) => height * y);
  const stick = (d: string, key: string) => (
    <g key={key}>
      <path d={d} stroke="#6b4d20" strokeWidth={3.4} />
      <path d={d} stroke="#d9b56c" strokeWidth={2.2} />
    </g>
  );
  return (
    <g fill="none" strokeLinecap="round">
      {[-side, side].map((x) => stick(`M ${x} 2 L ${x * 0.9} ${height}`, `post${x}`))}
      {bars.map((y) => stick(`M ${-side - 5} ${y} H ${side + 5}`, `bar${y}`))}
      {bars.flatMap((y) => [-side, side].map((x) => <path key={`${x}${y}`} d={`M ${x - 2.4} ${y - 2.4} L ${x + 2.4} ${y + 2.4} M ${x + 2.4} ${y - 2.4} L ${x - 2.4} ${y + 2.4}`} stroke="#f3e6c4" strokeWidth={1.1} />))}
    </g>
  );
};

/** Усы клубники: свисают через край горшка, на концах розетки */
const Runners = () => (
  <g fill="none" strokeLinecap="round">
    {[[1, 45, 17, 1], [-1, 40, 25, 0.85], [1, 31, 33, 0.7]].map(([side, x, y, size]) => (
      <g key={x}>
        <path d={`M ${side * 5} -5 C ${side * 20} -24 ${side * x} -18 ${side * x} ${y}`} stroke="#7a3d2c" strokeWidth={2.2} />
        <path d={`M ${side * 5} -5 C ${side * 20} -24 ${side * x} -18 ${side * x} ${y}`} stroke="#b5654a" strokeWidth={1.2} />
        <g transform={`translate(${side * x} ${y}) scale(${size})`} fill="#4f9a3a" stroke="#255c22" strokeWidth={0.7}>
          {[-62, 62, 0].map((angle) => <path key={angle} d="M 0 0 C -7 -4 -6 -12 0 -14 C 6 -12 7 -4 0 0 Z M 0 -1 V -11" transform={`rotate(${angle})`} />)}
        </g>
      </g>
    ))}
  </g>
);

/** Растение целиком. Точка 0,0 – место, где стебель выходит из земли */
export const PlantFigure = memo(({ diseases = [], hasLadybugs = false, animated = false, ...look }: PlantFigureProps) => {
  const { base, scale, layers } = getPlantFrame(look);
  const [wide, high] = getSpread(look);
  const points = LEAF_POINTS[base] ?? [];
  const onTrellis = look.tied && getKind(look.variety) === 'cucumber';
  // На ростке пятна и насекомые мельче
  const size = look.stage === 'sprout' ? 0.55 : 1;
  const sways = animated && (look.health ?? 100) > 0 && look.stage !== 'seed' && getKind(look.variety) !== 'cactus';
  return (
    <g className={sways ? 'art-sway-slow' : undefined}>
      <g transform={`scale(${(scale * wide).toFixed(3)} ${(scale * high).toFixed(3)})`} style={(look.health ?? 100) <= 0 ? { filter: 'sepia(0.9) saturate(0.7) brightness(0.62)' } : undefined}>
        {onTrellis && <Trellis base={base} />}
        {layers.map((layer) => <Shot key={layer.name} {...layer} />)}
        {diseases.includes('phytophthora') && <Spots points={points} size={2.6 * size} />}
        {diseases.includes('aphids') && <Aphids points={points.slice(0, 6)} size={size} />}
        {diseases.includes('mildew') && <Mildew points={points} size={size} />}
        {diseases.includes('mites') && <Mites points={points} size={size} />}
        {diseases.includes('whitefly') && <Whiteflies points={points.slice(0, 7)} size={size} />}
        {hasLadybugs && <Ladybugs points={points} size={size} />}
        {look.tied && !onTrellis && <Ties base={base} />}
        {look.runners && <Runners />}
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
