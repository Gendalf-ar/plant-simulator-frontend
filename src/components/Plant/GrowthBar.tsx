import { PlantStage } from '../../types/plant';

interface GrowthBarProps {
  progress: number;
  stage: PlantStage;
}

const stageColors: Record<PlantStage, string> = {
  [PlantStage.SEED]: 'bg-yellow-500',
  [PlantStage.SPROUT]: 'bg-green-300',
  [PlantStage.YOUNG]: 'bg-green-500',
  [PlantStage.MATURE]: 'bg-green-700',
  [PlantStage.FLOWERING]: 'bg-pink-400',
  [PlantStage.FRUITING]: 'bg-red-500',
};

export const GrowthBar = ({ progress, stage }: GrowthBarProps) => {
  const color = stageColors[stage] || 'bg-green-500';

  return (
    <div className="w-full mt-4">
      <div className="flex justify-between text-sm text-gray-600 mb-1">
        <span>Прогресс</span>
        <span>{Math.round(progress)}%</span>
      </div>
      <div className="w-full bg-gray-200 rounded-full h-4 overflow-hidden">
        <div
          className={`h-full ${color} transition-all duration-500 ease-out rounded-full`}
          style={{ width: `${Math.min(progress, 100)}%` }}
        />
      </div>
    </div>
  );
};
export default GrowthBar;