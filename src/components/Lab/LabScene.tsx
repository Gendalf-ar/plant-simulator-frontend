import { describeStage, PLANT_NAMES } from '../../data/labText';
import type { LabFrame } from '../../utils/lab';
import { getPlantLook } from '../../utils/plantLook';
import { PlantFigure } from '../Art/PlantFigure';
import { PotFigure } from '../Art/PotFigure';
import { RootsView } from '../Art/RootsFigure';
import { getPot } from '../Art/artUtils';

const CELL = 120;
const HEIGHT = 196;
const FLOOR = 184;
const SCALE = 0.98;
/** Дни в опыте летят быстро, и куст меняется быстрее, чем в саду */
const LAB_MORPH_MS = 450;

interface LabSceneProps {
  frames: LabFrame[];
  /** Свет в каждой ячейке, часов в сутки. Чем его меньше, тем темнее */
  hours: number[];
  /** Показать корни в разрезе */
  isRoots?: boolean;
}

/** Тому, кто остался в маленьком горшке, расти некуда */
const getBushScale = ({ potId, stage }: LabFrame['plant']) => (potId === 'pot-small' && (stage === 'flowering' || stage === 'fruiting') ? 0.74 : 1);

/** Растения опыта рядом, каждое в своей ячейке */
export const LabScene = ({ frames, hours, isRoots = false }: LabSceneProps) => (
  <svg viewBox={`0 0 ${CELL * frames.length} ${HEIGHT}`} className="block w-full" role="img"
    aria-label={frames.map(({ plant }, i) => `Растение ${PLANT_NAMES[i]}: ${plant.health <= 0 ? 'погибло' : `${describeStage(plant.stage, plant.variety).toLowerCase()}, здоровье ${Math.round(plant.health)}%`}`).join('. ')}>
    {frames.map(({ plant }, i) => (
      <g key={i} transform={`translate(${CELL * i} 0)`}>
        <rect x={2} y={2} width={CELL - 4} height={HEIGHT - 4} rx={12} fill="#fdf6d8" stroke="#d9cfae" />
        <rect x={2} y={2} width={CELL - 4} height={HEIGHT - 4} rx={12} fill="#27364a" opacity={Math.min(0.42, (1 - hours[i] / 24) * 0.5)} />
        <rect x={26} y={6} width={CELL - 52} height={5} rx={2.5} fill={hours[i] > 0 ? '#ffd75e' : '#8b93a0'} />
        <path d={`M 4 ${FLOOR - 6} H ${CELL - 4} V ${HEIGHT - 14} Q ${CELL - 4} ${HEIGHT - 3} ${CELL - 15} ${HEIGHT - 3} H 15 Q 4 ${HEIGHT - 3} 4 ${HEIGHT - 14} Z`} fill="#c9a877" />
        <g transform={`translate(${CELL / 2} ${FLOOR - getPot(plant.potId).height * SCALE}) scale(${SCALE})`}>
          {isRoots ? <RootsView plant={plant} bush={getBushScale(plant)} morphMs={LAB_MORPH_MS} /> : (
            <>
              <PotFigure potId={plant.potId} substrateId={plant.substrateId} moisture={Math.round(plant.waterLevel)} flood={Math.round(plant.flood ?? 0)} />
              <g transform={`scale(${getBushScale(plant)})`}>
              <PlantFigure
                variety={plant.variety} strainId={plant.strainId} stage={plant.stage} progress={Math.round(plant.progress)} health={Math.round(plant.health)}
                water={Math.round(plant.waterLevel)} flood={Math.round(plant.flood ?? 0)} diseases={plant.diseases} {...getPlantLook(plant)} morphMs={LAB_MORPH_MS}
              />
              </g>
            </>
          )}
        </g>
      </g>
    ))}
  </svg>
);

/** Что показать под лампами: сами растения или их корни */
export const ViewSwitch = ({ isRoots, onChange }: { isRoots: boolean; onChange: (isRoots: boolean) => void }) => (
  <div className="mt-2 flex justify-center gap-2">
    <button type="button" aria-pressed={!isRoots} className={`chip ${isRoots ? '' : 'chip-active'}`} onClick={() => onChange(false)}>Растения</button>
    <button type="button" aria-pressed={isRoots} className={`chip ${isRoots ? 'chip-active' : ''}`} onClick={() => onChange(true)}>Корни</button>
  </div>
);
