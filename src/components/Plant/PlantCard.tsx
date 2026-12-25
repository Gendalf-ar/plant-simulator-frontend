// src/components/Plant/PlantCard.tsx

import type { PlantState } from '../../types/plant';
import { SEED_STRAINS } from '../../data/seedData';
import { Icon, ProgressBar, Button } from '../UI';
import { PlantArt } from '../Art/PlantArt';
import { usePlantStore } from '../../store/plantStore';
import { useGameStore } from '../../store/gameStore';
import { useNotification } from '../../hooks/useNotification';
import { calculateComfortScore as comfortScore } from '../../utils/comfortScore';
import { DAY_DURATION_SECONDS } from '../../utils/constants'; // 🔥 импорт

interface PlantCardProps {
  plant: PlantState;
  onInfoClick: (plant: PlantState) => void;
  onHarvest: (plantId: string) => void;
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

export const PlantCard = ({ plant, onInfoClick, onHarvest }: PlantCardProps) => {
  const { waterPlant, fertilizePlant, removePlant } = usePlantStore();
  const { inventory } = useGameStore();
  const { error, success } = useNotification();
  const strain = SEED_STRAINS.find(s => s.id === plant.strainId);
  const stageLabel = stageLabels[plant.stage] || plant.stage;

  const ideal = strain?.idealConditions;

  let comfortScoreValue = 0;
  if (ideal) {
    comfortScoreValue = comfortScore(plant, ideal);
  }

  // 🔥 ИСПРАВЛЕННЫЙ РАСЧЁТ ВОЗРАСТА (в игровых днях)
  const daysSincePlanted = Math.floor((Date.now() - plant.plantedAt) / (DAY_DURATION_SECONDS * 1000));

  // Расчёт объёма воды на основе горшка
  const getWaterVolume = () => {
    const potId = plant.potId;
    const potItem = potId ? inventory.find(i => i.id === potId) : null;
    const pot = potItem?.equipment as any;
    const baseVolume = 0.5;
    const volumeMultiplier = pot?.volumeMultiplier ?? 1;
    return baseVolume * volumeMultiplier;
  };

  const handleWater = (e: React.MouseEvent) => {
    e.stopPropagation();
    const volume = getWaterVolume();
    if (!waterPlant(plant.plantId, volume)) {
      error('💧 В баке мало воды. Нажмите на растение и наполните бак');
    }
  };

  const handleFertilize = (e: React.MouseEvent) => {
    e.stopPropagation();
    const result = fertilizePlant(plant.plantId);
    if (result === 'empty') error('🧪 Нет удобрения. Купите его в магазине');
    else if (result === 'full') success('🌿 Растение сыто, удобрение не нужно');
  };

  const handleRemove = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (window.confirm(`Удалить растение ${strain?.name || '?'}?`)) {
      removePlant(plant.plantId);
    }
  };

  const isDead = plant.health <= 0;
  const isRipe = !isDead && plant.stage === 'fruiting' && plant.progress >= 100;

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
                ❤️ {Math.round(plant.health)}%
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

          {/* Дней с посадки (исправлено) */}
          <div className="mt-1 text-xs text-gray-400 flex justify-end">
            <span>🌱 {daysSincePlanted} дн.</span>
          </div>

          <div className="flex gap-2 mt-2">
            {isRipe && (
              <Button
                size="sm"
                variant="primary"
                className="flex-1 text-xs px-2 py-1"
                onClick={(e) => { e.stopPropagation(); onHarvest(plant.plantId); }}
              >
                🧺 Собрать урожай
              </Button>
            )}
            {!isRipe && (
            <>
            <Button
              size="sm"
              variant="secondary"
              className="text-xs px-2 py-1"
              onClick={handleWater}
              disabled={isDead}
            >
              <Icon name="action.water" size="sm" /> Полив
            </Button>
            <Button
              size="sm"
              variant="primary"
              className="text-xs px-2 py-1"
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
            >
              <Icon name="action.remove" size="sm" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};