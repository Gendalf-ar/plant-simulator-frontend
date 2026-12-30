import { PlantFigure } from './PlantFigure';
import type { PlantFigureProps } from './PlantFigure';
import { PotFigure } from './PotFigure';
import { getPot } from './artUtils';

interface PlantArtProps extends PlantFigureProps {
  potId?: string | null;
  substrateId?: string | null;
  className?: string;
  label?: string;
  onPot?: () => void;
}

/** Отдельная картинка: растение в горшке */
export const PlantArt = ({ potId, substrateId, className, label, onPot, ...plant }: PlantArtProps) => {
  const floor = 212;
  return (
    <svg viewBox="30 0 140 220" className={className} role="img" aria-label={label}>
      <g transform={`translate(100 ${floor - getPot(potId).height})`}>
        <PotFigure potId={potId} substrateId={substrateId} moisture={plant.water} flood={plant.flood} />
        <PlantFigure {...plant} />
        {onPot && <rect x={-50} y={4} width={100} height={getPot(potId).height} fill="transparent" className="cursor-pointer" onClick={(e) => { e.stopPropagation(); onPot(); }} />}
      </g>
    </svg>
  );
};
