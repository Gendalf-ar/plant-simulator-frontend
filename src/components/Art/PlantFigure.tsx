import { lazy, memo, Suspense, useEffect, useState } from 'react';
import type { FruitForm } from '../../config/seeds/forms';
import type { FruitColor } from '../../config/seeds/genetics';
import { loadShot, useMorph } from '../../hooks/useMorph';
import { Fade } from './Fade';
import { getDroop, getFruitShot, getKind, getPlantFrame, getShotBox, getSpread } from './plantFrames';
import type { Droop, PlantFrame, PlantLook } from './plantFrames';
import { PLANT_SHOTS } from './plantShots';

export interface PlantFigureProps extends PlantLook {
  /** По листьям ползают божьи коровки */
  hasLadybugs?: boolean;
  animated?: boolean;
  /** За сколько миллисекунд один снимок перетекает в другой */
  morphMs?: number;
}

/** Без связи сад обойдётся без насекомых: из-за них он не должен ломаться */
const Insects = lazy(() => import('./Insects').catch(() => ({ default: () => <></> })));
const PESTS = ['aphids', 'mites', 'whitefly'];

/** Растение растёт на глазах: снимки сменяются медленно */
const MORPH_MS = 2600;
/** Листья повисают и поднимаются в два приёма, каждый короче обычного */
const DROOP_SHARE = 0.55;

/** Снимок объёмной модели. 0,0 – место, где стебель выходит из земли */
const Shot = ({ name, opacity, isReady }: { name: string; opacity: number; isReady: boolean }) => {
  const [isLoaded, setLoaded] = useState(isReady);
  useEffect(() => {
    if (isLoaded) return;
    let isActual = true;
    loadShot(name).then(() => { if (isActual) setLoaded(true); }, () => {});
    return () => { isActual = false; };
  }, [name, isLoaded, opacity]);
  const box = getShotBox(name);
  if (!box) return null;
  const [x, y, width, height] = box;
  return <image href={`/images/plants/real/${name}.webp`} x={x} y={y} width={width} height={height} className={name.includes('-ill-') ? 'art-tint art-ill' : 'art-tint'} style={{ opacity: isLoaded ? opacity : 0 }} preserveAspectRatio="none" />;
};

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

/** Место прививки: косой срез под прозрачной прищепкой */
const GraftClip = ({ k }: { k: number }) => (
  <g transform={`translate(0 ${-9 * k}) scale(${k})`} strokeLinecap="round" strokeLinejoin="round">
    <path d="M -3.2 2.6 L 3.2 -2.2" stroke="#6b4a22" strokeWidth={1.5} />
    <path d="M -4.4 -4.6 H 4 Q 5.4 -4.6 5.4 -3.2 V 3.4 Q 5.4 4.8 4 4.8 H -4.4 Z" fill="#8fd0ee" fillOpacity={0.72} stroke="#2c7ca3" strokeWidth={0.9} />
    <path d="M 5 -2.4 L 11.5 -5.4 M 5 2.6 L 11.5 5" stroke="#2c7ca3" strokeWidth={2.1} />
    <path d="M -2.8 -3 H 2.6" stroke="#fff" strokeWidth={1.1} opacity={0.9} />
  </g>
);

type Layer = PlantFrame['layers'][number];

/** Снимок со всеми оттенками, пятнами и насекомыми */
interface Drawn extends PlantFrame {
  look: string;
  /** Масштаб по ширине и по высоте */
  wide: number;
  high: number;
  /** На ростке насекомые мельче */
  insectSize: number;
  isDead: boolean;
  isTied: boolean;
  isGrafted: boolean;
  ailments: string[];
  hasLadybugs: boolean;
}

const Snapshot = ({ base, layers, wide, high, insectSize: size, isDead, isTied, isGrafted, ailments, hasLadybugs, ms }: Drawn & { ms: number }) => {
  // Исчезнувший оттенок остаётся прозрачным: так он гаснет, а не пропадает
  const [seen, setSeen] = useState(() => layers.map((layer) => ({ ...layer, isReady: true })));
  const fresh = layers.filter(({ name }) => !seen.some((s) => s.name === name));
  if (fresh.length) setSeen([...seen, ...fresh.map((layer) => ({ ...layer, isReady: false }))]);
  const getOpacity = (name: string) => layers.find((layer) => layer.name === name)?.opacity ?? 0;
  // Признаки на листьях лежат под плодами
  const getRank = ({ name, tint }: Layer) => (name === base ? 0 : tint === 'leaf' ? 1 : 2);
  // Насекомые и места для них загружаются, когда на растении впервые кто-то появился
  const isCrawling = hasLadybugs || ailments.some((id) => PESTS.includes(id));
  const [hasInsects, setHasInsects] = useState(isCrawling);
  if (isCrawling && !hasInsects) setHasInsects(true);
  return (
    <g
      className="art-grow"
      style={{ transform: `scale(${wide.toFixed(3)}, ${high.toFixed(3)})`, transitionDuration: `${ms}ms`, filter: isDead ? 'sepia(0.9) saturate(0.7) brightness(0.62)' : undefined }}
    >
      {[...seen].sort((a, b) => getRank(a) - getRank(b)).map(({ name, isReady }) => <Shot key={name} name={name} opacity={getOpacity(name)} isReady={isReady} />)}
      {hasInsects && <Suspense fallback={null}><Insects base={base} size={size} ailments={ailments} hasLadybugs={hasLadybugs} /></Suspense>}
      <Fade show={isTied}><Ties base={base} /></Fade>
      <Fade show={isGrafted}><g transform={`scale(${(1 / wide).toFixed(3)}, ${(1 / high).toFixed(3)})`}><GraftClip k={size < 1 ? 0.6 : 1} /></g></Fade>
    </g>
  );
};

/** Во сколько раз один снимок на сцене шире и выше другого */
const getRatio = (from: Drawn, to: Drawn) => {
  const [a, b] = [PLANT_SHOTS[from.base], PLANT_SHOTS[to.base]];
  const limit = (value: number) => Math.max(0.4, Math.min(2.5, value));
  return a && b ? [limit((a[2] * from.wide) / (b[2] * to.wide)), limit((a[1] * from.high) / (b[1] * to.high))] : [1, 1];
};

/** Прежний куст тянется к размеру нового и тает, новый проступает из его размера */
const getMorphStyle = ([x, y]: number[], ms: number) => ({ '--morph-x': x.toFixed(3), '--morph-y': y.toFixed(3), animationDuration: `${ms}ms` }) as React.CSSProperties;

/** Растение целиком. Точка 0,0 – место, где стебель выходит из земли */
export const PlantFigure = memo(({ diseases = [], hasLadybugs = false, animated = false, morphMs = MORPH_MS, ...rest }: PlantFigureProps) => {
  const target = getDroop(rest);
  const [droop, setDroop] = useState(target);
  const look: PlantLook = { ...rest, diseases, droop };
  const isDead = (look.health ?? 100) <= 0;
  const frame = getPlantFrame(look);
  const [wide, high] = getSpread(look);
  const live: Drawn = {
    ...frame, wide: frame.scale * wide, high: frame.scale * high, insectSize: look.stage === 'sprout' ? 0.55 : 1,
    isDead, isTied: look.tied ?? false, isGrafted: look.grafted ?? false, ailments: diseases, hasLadybugs,
    look: JSON.stringify([frame, wide, high, isDead, look.tied, look.grafted, diseases, hasLadybugs]),
  };
  const [isDrooping, setIsDrooping] = useState(false);
  const ms = isDrooping ? morphMs * DROOP_SHARE : morphMs;
  const { shown, next } = useMorph(live, ms);
  // Следующий шаг – когда закончился прежний: листья не перескакивают из бодрых сразу в повисшие
  if (!next && shown.key === live.key) {
    if (droop !== target) {
      setDroop((droop + Math.sign(target - droop)) as Droop);
      setIsDrooping(true);
    } else if (isDrooping) setIsDrooping(false);
  }
  const sways = animated && !isDead && look.stage !== 'seed' && getKind(look.variety) !== 'cactus';
  // Семя не тянется вместе с ростком
  const leaving = next && (/-s\d$/.test(shown.base) ? [1, 1] : getRatio(next, shown));
  return (
    <g className={sways ? 'art-sway-slow' : undefined}>
      <g key={shown.key} className={leaving ? 'art-morph-out' : undefined} style={leaving ? getMorphStyle(leaving, ms) : undefined}>
        <Snapshot {...shown} ms={ms} />
      </g>
      {next && (
        <g key={next.key} className="art-morph-in" style={getMorphStyle(getRatio(shown, next), ms)}>
          <Snapshot {...next} ms={ms} />
        </g>
      )}
    </g>
  );
});

PlantFigure.displayName = 'PlantFigure';

/** Размер большей стороны плода в единицах рисунка */
const FRUIT_SIZE = 48;

/** Один спелый плод сорта, центр в 0,0 */
export const HarvestFruit = ({ variety, color, form }: { variety: string; color?: FruitColor; form?: FruitForm }) => {
  const name = getFruitShot(variety, color, form);
  const [, , width, height] = getShotBox(name) ?? [0, 0, 1, 1];
  const k = FRUIT_SIZE / Math.max(width, height);
  return <image href={`/images/plants/real/${name}.webp`} x={(-width * k) / 2} y={(-height * k) / 2} width={width * k} height={height * k} />;
};
