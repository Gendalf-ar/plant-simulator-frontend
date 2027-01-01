import { memo } from 'react';
import { findSystem } from '../../utils/hydro';
import { getRootFill } from '../../utils/pots';
import { getRootState, ROOT_FROM } from '../../utils/roots';
import type { RootState } from '../../utils/roots';
import type { PlantState } from '../../types/plant';
import { getPot, getSubstrate, mix, rnd } from './artUtils';
import { PlantFigure } from './PlantFigure';
import { getPlantLook } from '../../utils/plantLook';
import { PotFigure } from './PotFigure';

interface CutProps {
  potId?: string | null;
  substrateId?: string | null;
  /** Насколько корни заняли горшок, 0–1 и больше */
  fill: number;
  state: RootState;
  moisture: number;
  flood: number;
  salts: number;
}

type Point = [number, number];
const WALLS: Record<string, string> = { 'pot-small': '#a8562f', 'pot-medium': '#2a2e33', 'pot-large': '#4a4f55', 'pot-glazed': '#31598a', 'pot-xl': '#7d9659', 'pot-air': '#33383d' };

const toPath = (points: Point[]) => points.map(([x, y], i) => `${i ? 'L' : 'M'} ${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');

/** Корни растут от стебля вниз и в стороны, у стенки поворачивают и идут вдоль неё */
const growRoots = (fill: number, getWidth: (y: number) => number, bottom: number, isHanging: boolean) => {
  const share = Math.min(1, fill);
  const thick: string[] = [];
  const middle: string[] = [];
  const thin: string[] = [];
  const tips: string[] = [];
  const count = Math.round(3 + 9 * share);
  for (let i = 0; i < count; i++) {
    const seed = i * 97 + 5;
    const spread = isHanging ? 0.5 : 1.25;
    let angle = ((i + 0.5) / count - 0.5) * 2 * spread + (rnd(seed) - 0.5) * 0.3;
    let [x, y]: Point = [(i / count - 0.5) * (isHanging ? 16 : 3), 1];
    const points: Point[] = [[x, y]];
    const steps = Math.round((5 + 30 * share) * (0.7 + rnd(seed + 1) * 0.6) * (fill > 1 ? 1.35 : 1));
    for (let k = 1; k <= steps; k++) {
      angle += (rnd(seed + k * 3) - 0.5) * 0.7 - angle * (isHanging ? 0.12 : 0.035);
      x += Math.sin(angle) * 2;
      y += Math.max(-0.2, Math.cos(angle)) * 2;
      const wall = getWidth(y) - 1.6;
      if (Math.abs(x) > wall) { x = Math.sign(x) * (wall - rnd(seed + k) * 1.5); angle = -Math.sign(x) * 0.15; }
      if (y > bottom - 2) { y = bottom - 2 - rnd(seed + k + 9) * 3; angle = (angle >= 0 ? 1 : -1) * 1.45; }
      points.push([x, y]);
      // Тонкие боковые корешки
      if (k > 2 && rnd(seed + k * 7) < 0.62) {
        const side = rnd(seed + k * 11) < 0.5 ? -1 : 1;
        const turn = angle + side * (0.7 + rnd(seed + k * 13) * 0.6);
        const length = (2.5 + rnd(seed + k * 17) * 6) * (0.5 + 0.5 * share);
        const limit = (px: number, py: number): Point => [Math.max(-getWidth(py) + 1.2, Math.min(getWidth(py) - 1.2, px)), Math.min(bottom - 1, Math.max(1.5, py))];
        const half = limit(x + Math.sin(turn) * length * 0.5, y + Math.cos(turn) * length * 0.5);
        const end = limit(x + Math.sin(turn + side * 0.4) * length, y + Math.cos(turn + side * 0.4) * length + 0.6);
        thin.push(`M ${x.toFixed(1)} ${y.toFixed(1)} Q ${half[0].toFixed(1)} ${half[1].toFixed(1)} ${end[0].toFixed(1)} ${end[1].toFixed(1)}`);
        tips.push(toPath([half, end]));
      }
    }
    const a = Math.ceil(points.length * 0.3);
    const b = Math.ceil(points.length * 0.65);
    thick.push(toPath(points.slice(0, a + 1)));
    middle.push(toPath(points.slice(a, b + 1)));
    thin.push(toPath(points.slice(b)));
    tips.push(toPath(points.slice(-3)));
  }
  return { thick: thick.join(' '), middle: middle.join(' '), thin: thin.join(' '), tips: tips.join(' ') };
};

/** Кольца корней вдоль стенок и по дну: так выглядит ком, которому тесно */
const getCoils = (fill: number, getWidth: (y: number) => number, bottom: number) =>
  Array.from({ length: Math.round(Math.min(1, Math.max(0, (fill - 0.95) / 0.35)) * 15) }, (_, i) => {
    const y = i < 6 ? bottom - 1.5 - i * 1.1 : 8 + rnd(i + 31) * (bottom - 16);
    const w = getWidth(y) - 1.2;
    const sag = 1.5 + rnd(i + 57) * 3;
    if (i < 6) return `M ${-w} ${y - 2} Q ${-w * 0.5} ${y + sag * 0.5} 0 ${y - rnd(i) * 1.5} T ${w} ${y - 1.5}`;
    const side = i % 2 ? 1 : -1;
    return `M ${side * w} ${y - 5} Q ${side * (w - 1)} ${y + sag} ${side * w * (0.45 + rnd(i + 3) * 0.3)} ${y + sag + 1}`;
  }).join(' ');

/** Горшок в разрезе. Точка 0,0 – центр поверхности земли, как у целого горшка */
const PotCut = memo(({ potId, substrateId, fill, state, moisture, flood, salts }: CutProps) => {
  const { id, top, bottom: base, height } = getPot(potId);
  const system = findSystem(potId);
  // Корни висят свободно: в растворе или в тумане
  const isHanging = id === 'pot-dwc' || id === 'pot-aero';
  const bottom = height - 3;
  const getWidth = (y: number) => top - 3.5 + ((base - top) * Math.max(0, y)) / height;
  const shape = `M ${-getWidth(0)} 0.8 L ${-getWidth(bottom)} ${bottom - 3} Q ${-getWidth(bottom)} ${bottom} ${-getWidth(bottom) + 4} ${bottom} H ${getWidth(bottom) - 4} Q ${getWidth(bottom)} ${bottom} ${getWidth(bottom)} ${bottom - 3} L ${getWidth(0)} 0.8 Z`;
  const soil = getSubstrate(substrateId);
  const dark = (moisture / 100) * 0.4;
  const color = isHanging ? '#26333a' : mix(mix(soil.color, '#cdb48f', Math.max(0, 25 - moisture) / 80), '#1d120a', dark);
  const isRotten = state === 'rot' || state === 'dead';
  const illness = isRotten ? 1 : state === 'wet' ? 0.25 + 0.4 * Math.min(1, (flood - 30) / 40) : 0;
  const main = mix(state === 'dry' ? '#dcc9a0' : '#f3e8cf', '#94643a', illness);
  const fine = mix(state === 'dry' ? '#e3d3b0' : '#fffaf0', '#a87a4d', illness);
  const roots = fill > 0.04 ? growRoots(fill, getWidth, bottom, isHanging) : null;
  const coils = isHanging ? '' : getCoils(fill, getWidth, bottom);
  const clip = `cut-${id}`;
  const level = id === 'pot-dwc' ? 9 : flood > 30 ? bottom * (1 - 0.75 * Math.min(1, flood / 90)) : null;

  return (
    <g>
      <clipPath id={clip}><path d={shape} /></clipPath>
      <path d={shape} fill={color} stroke={WALLS[id] ?? '#3b444c'} strokeWidth={3} strokeLinejoin="round" />
      <g clipPath={`url(#${clip})`}>
        {!isHanging && Array.from({ length: 230 }, (_, i) => {
          const y = 1 + rnd(i + 11) * bottom;
          const grain = soil.getGrain(i + 360);
          return <circle key={i} cx={(rnd(i + 401) * 2 - 1) * getWidth(y)} cy={y} r={grain.size * (0.35 + rnd(i + 180) * 0.7)} fill={mix(mix(grain.grain, '#1d120a', dark), i % 3 ? '#1d120a' : '#ffffff', rnd(i + 270) * 0.25)} opacity={0.85} />;
        })}
        {/* Земля отошла от стенок и потрескалась */}
        {state === 'dry' && !system && (
          <g fill="none" stroke="#20140b" strokeLinecap="round" opacity={0.75}>
            {[-1, 1].map((side) => <path key={side} d={`M ${side * getWidth(0)} 0 L ${side * getWidth(bottom)} ${bottom}`} strokeWidth={4.5} />)}
            <path d={`M -14 1 L -11 7 L -13 12 M 9 1 L 12 6 L 10 10 L 13 15 M ${-getWidth(20)} 21 L ${-getWidth(20) + 8} 23 L ${-getWidth(20) + 12} 20`} strokeWidth={1} />
          </g>
        )}
        {id === 'pot-aero' && Array.from({ length: 60 }, (_, i) => <circle key={i} cx={(rnd(i + 700) * 2 - 1) * getWidth(30)} cy={3 + rnd(i + 760) * bottom} r={0.4 + rnd(i) * 0.7} fill="#cfeaf5" opacity={0.5} />)}
        {level !== null && <rect x={-60} y={level} width={120} height={70} fill={isRotten ? '#56603a' : '#4b97bd'} opacity={0.42} />}
        {roots && (
          <g fill="none" strokeLinecap="round" strokeLinejoin="round">
            <g stroke="#140b05" opacity={0.38} transform="translate(0.5 0.7)">
              <path d={roots.thick} strokeWidth={2.4} /><path d={roots.middle} strokeWidth={1.6} /><path d={roots.thin} strokeWidth={0.8} />
            </g>
            <path d={roots.thin} stroke={fine} strokeWidth={0.55} opacity={isRotten ? 0.7 : 1} />
            {coils && <><path d={coils} stroke="#140b05" strokeWidth={1.7} opacity={0.4} transform="translate(0.3 0.6)" /><path d={coils} stroke={fine} strokeWidth={1.05} /></>}
            <path d={roots.middle} stroke={main} strokeWidth={1.15} />
            <path d={roots.thick} stroke={main} strokeWidth={1.9} />
            {state === 'burn' && <path d={roots.tips} stroke="#7a3412" strokeWidth={0.95} />}
          </g>
        )}
        {level !== null && <path d={`M -60 ${level} Q -30 ${level - 1} 0 ${level} T 60 ${level}`} stroke="#d5eef8" strokeWidth={0.8} fill="none" opacity={0.7} />}
        {/* В растворе поднимаются пузырьки воздуха, в залитой земле пузырится гниль */}
        {(id === 'pot-dwc' || isRotten) && level !== null && Array.from({ length: 14 }, (_, i) => (
          <circle key={i} cx={(rnd(i + 910) * 2 - 1) * (getWidth(20) - 4)} cy={level + 3 + rnd(i + 940) * (bottom - level - 5)} r={0.7 + rnd(i + 970) * 0.9} fill="#e9f7fc" fillOpacity={0.35} stroke="#e9f7fc" strokeWidth={0.3} />
        ))}
        {/* Белый налёт соли */}
        {salts > 15 && !isHanging && Array.from({ length: Math.round(salts * 0.8) }, (_, i) => (
          <circle key={i} cx={(rnd(i + 500) * 2 - 1) * getWidth(2)} cy={0.8 + rnd(i + 540) ** 2 * 5} r={0.45 + rnd(i + 580) * 0.7} fill="#fbfbf4" opacity={0.85} />
        ))}
      </g>
      {/* Стаканчик, в котором сидит растение */}
      {isHanging && (
        <g>
          <path d="M -13 -0.5 H 13 L 9.5 11 H -9.5 Z" fill="#2b3238" stroke="#161b1f" strokeWidth={0.8} />
          {Array.from({ length: 24 }, (_, i) => <circle key={i} cx={(rnd(i + 20) * 2 - 1) * 10.5} cy={0.4 + rnd(i + 60) * 8} r={1.5 + rnd(i) * 0.7} fill={i % 2 ? '#a9522f' : '#c8744a'} />)}
        </g>
      )}
    </g>
  );
});
PotCut.displayName = 'PotCut';

const FIRST_ROOT = 'M 0 2 C 2.4 7 -3.4 11 -0.6 17 C 1.4 21 -0.8 24 0.6 28';
const FIRST_LENGTH = 28;

/** Первый корешок семени. share – насколько он вырос, 0–1 */
const FirstRoot = ({ share }: { share: number }) => (
  <g fill="none" strokeLinecap="round" strokeDasharray={FIRST_LENGTH} strokeDashoffset={FIRST_LENGTH * (1 - share)}>
    <path d={FIRST_ROOT} stroke="#140b05" strokeWidth={3} opacity={0.4} transform="translate(0.6 0.6)" />
    <path d={FIRST_ROOT} stroke="#fffaf0" strokeWidth={2} />
  </g>
);

/** Растение и его корни в разрезе. Встраивается в чужую картинку, 0,0 – поверхность земли */
export const RootsView = ({ plant, bush = 1, morphMs }: { plant: PlantState; bush?: number; morphMs?: number }) => {
  const flood = findSystem(plant.potId) ? 0 : Math.round((plant.flood ?? 0) / 5) * 5;
  return (
    <g>
      <PotFigure potId={plant.potId} substrateId={plant.substrateId} moisture={Math.round(plant.waterLevel)} />
      <PotCut
        potId={plant.potId} substrateId={plant.substrateId} fill={Math.round(getRootFill(plant) * 40) / 40} state={getRootState(plant)}
        moisture={Math.round(plant.waterLevel / 5) * 5} flood={flood} salts={Math.round((plant.salts ?? 0) / 5) * 5}
      />
      {plant.stage === 'seed' && plant.progress > ROOT_FROM && plant.health > 0 && <FirstRoot share={(plant.progress - ROOT_FROM) / (100 - ROOT_FROM)} />}
      <g transform={`scale(${bush})`}>
        <PlantFigure
          variety={plant.variety} strainId={plant.strainId} stage={plant.stage} progress={Math.round(plant.progress)} health={Math.round(plant.health)}
          water={Math.round(plant.waterLevel)} flood={Math.round(plant.flood ?? 0)} diseases={plant.diseases} {...getPlantLook(plant)} morphMs={morphMs}
        />
      </g>
    </g>
  );
};

/** Крупно: горшок в разрезе и начало стебля */
export const RootsFigure = ({ plant, className }: { plant: PlantState; className?: string }) => {
  const { height } = getPot(plant.potId);
  return (
    <svg viewBox={`-62 -28 124 ${height + 38}`} className={className} role="img" aria-label="Корни в разрезе">
      <RootsView plant={plant} />
    </svg>
  );
};
