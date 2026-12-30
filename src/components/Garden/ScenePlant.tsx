import { useState } from 'react';
import type { PlantState } from '../../types/plant';
import { PlantFigure } from '../Art/PlantFigure';
import { getPlantTop } from '../Art/plantFrames';
import { PotFigure } from '../Art/PotFigure';
import { getPot, OUTLINE } from '../Art/artUtils';
import { useGameStore } from '../../store/gameStore';
import { ICONS } from '../../config/icons';
import { getPlantLook } from '../../utils/plantLook';
import { blurNeed } from '../../utils/exam';
import { getPlantNeed } from '../../utils/plantNeeds';
import type { PlantNeed } from '../../utils/plantNeeds';

interface ScenePlantProps {
  plant: PlantState;
  name: string;
  x: number;
  floor: number;
  scale: number;
  /** Выше этого значок не поднимается */
  top?: number;
  /** Растений много: не шевелим их, чтобы телефон не грелся */
  isStill?: boolean;
  onClick: () => void;
  /** Нажатие на горшок показывает корни */
  onPot?: () => void;
  onNeed: (need: PlantNeed) => void;
}

/** Растение в саду: горшок, само растение и капли в момент полива */
export const ScenePlant = ({ plant, name, x, floor, scale, top: limit = 24, isStill, onClick, onPot, onNeed }: ScenePlantProps) => {
  const need = blurNeed(plant, getPlantNeed(plant), useGameStore());
  const hasLadybugs = useGameStore((s) => (s.helpers.ladybugs ?? 0) > 0);
  // Вода сама только убывает, поэтому любой заметный рост уровня – это полив
  const [lastWater, setLastWater] = useState(plant.waterLevel);
  const [pours, setPours] = useState(0);
  if (plant.waterLevel !== lastWater) {
    setLastWater(plant.waterLevel);
    if (plant.waterLevel - lastWater > 1) setPours(pours + 1);
  }

  const ground = floor - getPot(plant.potId).height * scale;
  const top = ground - getPlantTop({ ...plant, ...getPlantLook(plant), water: plant.waterLevel }) * scale;

  return (
    <>
    <g
      transform={`translate(${x} ${ground}) scale(${scale})`}
      onClick={onClick}
      onKeyDown={(e) => { if (e.key === 'Enter') onClick(); }}
      role="button"
      tabIndex={0}
      aria-label={name}
      className="art-plant"
    >
      {/* Прозрачная область, чтобы по растению было легко попасть */}
      <rect x={-55} y={-135} width={110} height={185} fill="transparent" />
      <PotFigure potId={plant.potId} substrateId={plant.substrateId} moisture={Math.round(plant.waterLevel)} flood={Math.round(plant.flood ?? 0)} />
      <PlantFigure
        variety={plant.variety}
        strainId={plant.strainId}
        stage={plant.stage}
        progress={Math.round(plant.progress)}
        health={Math.round(plant.health)}
        water={Math.round(plant.waterLevel)}
        flood={Math.round(plant.flood ?? 0)}
        diseases={plant.diseases}
        hasLadybugs={hasLadybugs && plant.stage !== 'seed' && plant.stage !== 'sprout'}
        {...getPlantLook(plant)}
        animated={!isStill}
      />
      {onPot && <rect x={-46} y={4} width={92} height={getPot(plant.potId).height} fill="transparent" onClick={(e) => { e.stopPropagation(); onPot(); }} />}
      {pours > 0 && (
        <g key={pours}>
          {Array.from({ length: 12 }, (_, i) => (
            <path
              key={i}
              className="art-drop"
              d="M 0 -5 Q 4.5 1 0 4 Q -4.5 1 0 -5 Z"
              style={{ '--x': `${-33 + i * 6}px`, animationDelay: `${(i * 5) % 12 * 0.07}s` } as React.CSSProperties}
              fill="#5db4ea"
              stroke="#256b96"
              strokeWidth={0.9}
            />
          ))}
        </g>
      )}
    </g>
    {need && (
      <g transform={`translate(${x} ${Math.max(limit, top - 24)})`}>
        <g
          className="art-need"
          role="button"
          tabIndex={0}
          aria-label={`${name}: ${need.label}`}
          onClick={() => onNeed(need)}
          onKeyDown={(e) => { if (e.key === 'Enter') onNeed(need); }}
        >
          {/* Прозрачный круг увеличивает область нажатия */}
          <circle r={24} fill="transparent" />
          <path d="M -5 11 L 0 19 L 5 11 Z" fill="#fff" stroke={OUTLINE} strokeWidth={2} strokeLinejoin="round" />
          <circle r={15} fill="#fff" stroke={need.kind === 'harvest' ? '#d18f0c' : need.kind === 'flood' || need.kind === 'dead' ? '#d64545' : OUTLINE} strokeWidth={need.kind === 'harvest' ? 3 : 2} />
          <image href={ICONS[need.icon]} x={-10} y={-10} width={20} height={20} />
        </g>
      </g>
    )}
    </>
  );
};
