// src/components/Plant/PlantCard.tsx

import type { PlantState } from '../../types/plant';
import { SEED_STRAINS } from '../../data/seedData';
import { Icon, ProgressBar, Button } from '../UI';
import { PlantArt } from '../Art/PlantArt';
import { usePlantStore } from '../../store/plantStore';
import { usePlantCare } from '../../hooks/usePlantCare';
import type { TutorialStep } from '../../data/tutorial';
import { getPlantNeed, isRipe as isPlantRipe } from '../../utils/plantNeeds';
import { formatMinutes, getMinutesToHarvest } from '../../utils/growthTime';
import { calculateComfortScore as comfortScore } from '../../utils/comfortScore';

interface PlantCardProps {
  plant: PlantState;
  onInfoClick: (plant: PlantState) => void;
  onHarvest: (plantId: string) => void;
  /** Шаг обучения: подсвечивает нужную кнопку */
  hint?: TutorialStep | null;
}

const stageLabels: Record<string, string> = {
  seed: 'Семя',
  sprout: 'Росток',
  young: 'Молодое',
  mature: 'Взрослое',
  vegetative: 'Вегетация', // 🔥 добавлено
  flowering: 'Цветение',
  fruiting: 'Плодоношение',
};

export const PlantCard = ({ plant, onInfoClick, onHarvest, hint = null }: PlantCardProps) => {
  const removePlant = usePlantStore((s) => s.removePlant);
  const { water, feed } = usePlantCare();
  const strain = SEED_STRAINS.find(s => s.id === plant.strainId);
  const stageLabel = stageLabels[plant.stage] || plant.stage;

  const ideal = strain?.idealConditions;

  let comfortScoreValue = 0;
  if (ideal) {
    comfortScoreValue = comfortScore(plant, ideal);
  }

  const handleWater = (e: React.MouseEvent) => {
    e.stopPropagation();
    water(plant);
  };

  const handleFertilize = (e: React.MouseEvent) => {
    e.stopPropagation();
    feed(plant);
  };

  const handleRemove = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (window.confirm(`Удалить растение ${strain?.name || '?'}?`)) {
      removePlant(plant.plantId);
    }
  };

  const isDead = plant.health <= 0;
  const isRipe = isPlantRipe(plant);
  const need = getPlantNeed(plant);
  const minutesLeft = getMinutesToHarvest(plant);

  const comfortColor = comfortScoreValue > 70 ? 'bg-green-500' : comfortScoreValue > 40 ? 'bg-yellow-500' : 'bg-red-500';

  return (
    <div
      className={`bg-white rounded-xl shadow p-3 border-l-4 ${
        isDead
          ? 'border-red-500 opacity-60'
          : plant.stage === 'fruiting'
          ? 'border-yellow-500'
          : 'border-green-500'
      } cursor-pointer hover:shadow-md transition`}
      onClick={() => onInfoClick(plant)}
    >
      <div className="flex items-start gap-3">
        <div className="flex-shrink-0">
          <PlantArt
            variety={plant.variety}
            stage={plant.stage}
            progress={Math.round(plant.progress)}
            health={Math.round(plant.health)}
            water={Math.round(plant.waterLevel)}
            diseases={plant.diseases}
            potId={plant.potId}
            substrateId={plant.substrateId}
            label={stageLabel}
            className="h-24 w-auto"
          />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex justify-between items-start">
            <div>
              <p className="font-medium text-gray-800 truncate">
                {strain?.name || 'Неизвестный сорт'}
              </p>
              <p className="text-xs text-gray-500">
                {stageLabel} • {Math.round(plant.progress)}%
              </p>
            </div>
            <div className="flex items-center gap-1">
              <span className="text-xs font-medium text-gray-600">
                <Icon name="status.health" size="sm" /> {Math.round(plant.health)}%
              </span>
            </div>
          </div>

          <div className="mt-1">
            <ProgressBar
              value={plant.progress}
              max={100}
              color={isDead ? 'bg-red-400' : 'bg-green-500'}
              className="h-1.5"
            />
          </div>

          {/* Идеальные условия */}
          <div className="mt-1">
            <div className="flex justify-between text-xs text-gray-500">
              <span>Идеальные условия</span>
              <span>{comfortScoreValue}%</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-1.5">
              <div
                className={`h-1.5 rounded-full transition-all duration-500 ${comfortColor}`}
                style={{ width: `${comfortScoreValue}%` }}
              />
            </div>
          </div>

          {/* Что нужно растению и сколько ждать урожая */}
          <div className="mt-1.5 text-xs flex flex-wrap items-center justify-between gap-x-2 gap-y-1 min-h-5">
            {need && !isRipe ? (
              <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-amber-100 text-amber-900 px-2 py-0.5 font-medium">
                <Icon name={need.icon} size="sm" /> {need.label}
              </span>
            ) : <span />}
            {!isRipe && !isDead && minutesLeft !== null && (
              <span className="text-gray-600 whitespace-nowrap">Урожай через {formatMinutes(minutesLeft)}</span>
            )}
          </div>

          <div className="flex gap-2 mt-2">
            {isRipe && (
              <Button
                size="sm"
                variant="primary"
                className={`flex-1 text-xs px-2 py-1 ${hint === 'harvest' ? 'tutorial-target' : ''}`}
                onClick={(e) => { e.stopPropagation(); onHarvest(plant.plantId); }}
              >
                <Icon name="action.harvest" size="sm" className="mr-1" /> Собрать урожай
              </Button>
            )}
            {!isRipe && (
            <>
            <Button
              size="sm"
              variant="secondary"
              className={`text-xs px-2 py-1 gap-1 ${hint === 'water' ? 'tutorial-target' : ''}`}
              onClick={handleWater}
              disabled={isDead}
            >
              <Icon name="action.water" size="sm" /> Полив
            </Button>
            <Button
              size="sm"
              variant="primary"
              className={`text-xs px-2 py-1 gap-1 ${hint === 'fertilize' ? 'tutorial-target' : ''}`}
              onClick={handleFertilize}
              disabled={isDead}
            >
              <Icon name="action.fertilize" size="sm" /> Удобрить
            </Button>
            </>
            )}
            <Button
              size="sm"
              variant="danger"
              className="text-xs px-2 py-1"
              onClick={handleRemove}
              ariaLabel="Удалить растение"
            >
              <Icon name="action.remove" size="sm" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};