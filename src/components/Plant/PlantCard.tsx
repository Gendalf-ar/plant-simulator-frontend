// src/components/Plant/PlantCard.tsx

import type { PlantState } from '../../types/plant';
import { findStrain } from '../../config/seeds/registry';
import { Icon, ProgressBar, Button } from '../UI';
import { PlantArt } from '../Art/PlantArt';
import { useGameStore } from '../../store/gameStore';
import { usePlantStore } from '../../store/plantStore';
import { findTimelyBooster } from '../../utils/boosters';
import { usePlantCare } from '../../hooks/usePlantCare';
import type { TutorialStep } from '../../data/tutorial';
import { blurNeed } from '../../utils/exam';
import { getPlantNeed, isAsleep as isPlantAsleep, isRipe as isPlantRipe } from '../../utils/plantNeeds';
import { getPlantLook } from '../../utils/plantLook';
import { getStageLabel } from '../../data/stageLabels';
import { isDead } from '../../utils/flooding';
import { getCutProblem, isLuckyNature, NATURE_LEVEL } from '../../utils/nature';
import { isHerb } from '../../config/seeds/waves';
import { formatMinutes, getMinutesToHarvest } from '../../utils/growthTime';
import { getMinutesToDemand } from '../../utils/weather';
import { SEASON_BONUS } from '../../data/seasons';
import { calculateComfortScore as comfortScore } from '../../utils/comfortScore';

interface PlantCardProps {
  plant: PlantState;
  onInfoClick: (plant: PlantState) => void;
  onHarvest: (plantId: string) => void;
  /** Шаг обучения: подсвечивает нужную кнопку */
  hint?: TutorialStep | null;
}

export const PlantCard = ({ plant, onInfoClick, onHarvest, hint = null }: PlantCardProps) => {
  const removePlant = usePlantStore((s) => s.removePlant);
  const { water, feed } = usePlantCare();
  const strain = findStrain(plant.strainId);
  const stageLabel = getStageLabel(plant.stage, plant.variety);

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
    if (isDead(plant) || window.confirm(`Удалить растение ${strain?.name || '?'}?`)) {
      removePlant(plant.plantId);
    }
  };

  const isAsleep = isPlantAsleep(plant);
  const isRipe = isPlantRipe(plant);
  const need = blurNeed(plant, getPlantNeed(plant), useGameStore());
  const minutesLeft = getMinutesToHarvest(plant);
  const minutesToDemand = getMinutesToDemand(useGameStore((s) => s.season), useGameStore((s) => s.day), plant.variety);
  const timely = findTimelyBooster(plant, useGameStore((s) => s.inventory));

  const level = useGameStore((s) => s.profile.level);
  // Удачный куст можно сохранить черенком, а если нельзя – семенами
  const isLucky = isLuckyNature(plant.nature, strain?.own?.bred) && !plant.lineId && level >= NATURE_LEVEL;
  const canSeed = plant.stage === 'flowering' && !isHerb(plant.variety) && !plant.pollinated && !isDead(plant);
  const luckyText = !isLucky ? null : !getCutProblem(plant) ? 'Удачный куст: возьмите черенок' : canSeed ? 'Удачный куст: оставьте семена' : null;

  const comfortColor = comfortScoreValue > 70 ? 'bg-primary-400' : comfortScoreValue > 40 ? 'bg-amber-400' : 'bg-red-500';

  return (
    <div
      className={`bg-white rounded-xl shadow-card p-3 border-2 ${
        isAsleep
          ? 'border-blue-300'
          : isRipe
          ? 'border-amber-400'
          : 'border-transparent'
      } cursor-pointer hover:shadow-card-hover transition`}
      onClick={() => onInfoClick(plant)}
    >
      <div className="flex items-start gap-3">
        <div className="tile w-20 min-[400px]:w-24 self-stretch py-2">
          <PlantArt
            variety={plant.variety}
            strainId={plant.strainId}
            stage={plant.stage}
            progress={Math.round(plant.progress)}
            health={Math.round(plant.health)}
            water={Math.round(plant.waterLevel)}
            flood={Math.round(plant.flood ?? 0)}
            diseases={plant.diseases}
            {...getPlantLook(plant)}
            potId={plant.potId}
            substrateId={plant.substrateId}
            label={stageLabel}
            className="h-28 w-auto"
          />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex justify-between items-start gap-2">
            <div className="min-w-0">
              <p className="font-bold text-gray-800 leading-tight">
                {strain?.name || 'Неизвестный сорт'}
              </p>
              <p className="text-xs text-gray-500">
                {stageLabel} • {Math.round(plant.progress)}%
              </p>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <span className="text-xs font-bold text-gray-600 whitespace-nowrap">
                <Icon name="status.health" size="sm" /> {Math.round(plant.health)}%
              </span>
            </div>
          </div>

          <div className="mt-1">
            <ProgressBar
              value={plant.progress}
              max={100}
              color={isAsleep ? 'bg-surface-400' : 'bg-primary-500'}
              className="mt-1.5"
            />
          </div>

          {/* Идеальные условия */}
          <div className="mt-1">
            <div className="flex justify-between text-xs text-gray-500">
              <span>Идеальные условия</span>
              <span>{comfortScoreValue}%</span>
            </div>
            <div className="meter w-full h-2">
              <div
                className={`transition-all duration-500 ${comfortColor}`}
                style={{ width: `${comfortScoreValue}%` }}
              />
            </div>
          </div>

          {/* Что нужно растению и сколько ждать урожая */}
          <div className="mt-1.5 text-xs flex flex-wrap items-center justify-between gap-x-2 gap-y-1 min-h-5">
            {need && !isRipe ? (
              <span className={`inline-flex min-w-0 items-center gap-1 rounded-full px-2 py-0.5 font-medium ${need.kind === 'flood' || need.kind === 'dead' ? 'bg-red-100 text-red-900' : 'bg-amber-100 text-amber-900'}`}>
                <Icon name={need.icon} size="sm" /> {need.label}
              </span>
            ) : timely ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-green-100 text-green-900 px-2 py-0.5 font-medium">
                <Icon name="action.fertilize" size="sm" /> Пора внести: {timely.name}
              </span>
            ) : luckyText ? (
              <span className="rounded-full bg-green-100 text-green-900 px-2 py-0.5 font-medium">{luckyText}</span>
            ) : isRipe && minutesToDemand !== null ? (
              <span className="rounded-full bg-green-100 text-green-900 px-2 py-0.5 font-medium first-letter:uppercase inline-block">
                {minutesToDemand === 0 && 'Сейчас '}цена +{Math.round((SEASON_BONUS - 1) * 100)}%{minutesToDemand > 0 && ` через ${formatMinutes(minutesToDemand)}`}
              </span>
            ) : <span />}
            {!isRipe && minutesLeft !== null && (
              <span className="text-gray-600 whitespace-nowrap">Урожай через {formatMinutes(minutesLeft)}</span>
            )}
          </div>

          <div className="flex flex-wrap gap-1.5 min-[400px]:gap-2 mt-2">
            {isRipe && (
              <Button
                size="sm"
                variant="success"
                className={`flex-1 ${hint === 'harvest' ? 'tutorial-target' : ''}`}
                onClick={(e) => { e.stopPropagation(); onHarvest(plant.plantId); }}
              >
                <Icon name="action.harvest" size="sm" className="mr-1" /> Собрать урожай
              </Button>
            )}
            {!isRipe && !isDead(plant) && (
            <>
            <Button
              size="sm"
              variant="secondary"
              className={`flex-1 !px-1.5 ${hint === 'water' ? 'tutorial-target' : ''}`}
              onClick={handleWater}
            >
              <Icon name="action.water" size="sm" className="hidden min-[400px]:inline-block" /> Полив
            </Button>
            <Button
              size="sm"
              variant="primary"
              className={`flex-1 !px-1.5 ${hint === 'fertilize' ? 'tutorial-target' : ''}`}
              onClick={handleFertilize}
            >
              <Icon name="action.fertilize" size="sm" className="hidden min-[400px]:inline-block" /> Удобрить
            </Button>
            </>
            )}
            <Button
              size="sm"
              variant="outline"
              className={isDead(plant) ? 'flex-1' : '!px-2 min-[400px]:!px-2.5'}
              onClick={handleRemove}
              ariaLabel="Удалить растение"
            >
              <Icon name="action.remove" size="sm" />{isDead(plant) && ' Убрать растение'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};