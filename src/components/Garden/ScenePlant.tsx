import { useState } from 'react';
import type { PlantState } from '../../types/plant';
import { PlantFigure } from '../Art/PlantFigure';
import { PotFigure } from '../Art/PotFigure';
import { getPot } from '../Art/artUtils';

interface ScenePlantProps {
  plant: PlantState;
  name: string;
  x: number;
  floor: number;
  scale: number;
  onClick: () => void;
}

/** Растение в саду: горшок, само растение и капли в момент полива */
export const ScenePlant = ({ plant, name, x, floor, scale, onClick }: ScenePlantProps) => {
  // Вода сама только убывает, поэтому любой заметный рост уровня – это полив
  const [lastWater, setLastWater] = useState(plant.waterLevel);
  const [pours, setPours] = useState(0);
  if (plant.waterLevel !== lastWater) {
    setLastWater(plant.waterLevel);
    if (plant.waterLevel - lastWater > 1) setPours(pours + 1);
  }

  return (
    <g
      transform={`translate(${x} ${floor - getPot(plant.potId).height * scale}) scale(${scale})`}
      onClick={onClick}
      onKeyDown={(e) => { if (e.key === 'Enter') onClick(); }}
      role="button"
      tabIndex={0}
      aria-label={name}
      className="art-plant"
    >
      {/* Прозрачная область, чтобы по растению было легко попасть */}
      <rect x={-55} y={-135} width={110} height={185} fill="transparent" />
      <PotFigure potId={plant.potId} substrateId={plant.substrateId} moisture={Math.round(plant.waterLevel)} />
      <PlantFigure
        variety={plant.variety}
        stage={plant.stage}
        progress={Math.round(plant.progress)}
        health={Math.round(plant.health)}
        water={Math.round(plant.waterLevel)}
        diseases={plant.diseases}
        animated
      />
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
  );
};
