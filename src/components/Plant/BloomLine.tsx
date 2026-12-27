import { Link } from 'react-router-dom';
import { findStrain } from '../../config/seeds/registry';
import { useGameStore } from '../../store/gameStore';
import type { PlantState } from '../../types/plant';
import { FLOWERING_HOURS, getDayLength } from '../../utils/lighting';

/** Чего ждёт фотопериодный сорт, чтобы зацвести */
export const BloomLine = ({ plant }: { plant: PlantState }) => {
  const settings = useGameStore((s) => s.selectedEquipment);
  if (!plant.isPhotoperiod || plant.stage !== 'vegetative') return null;
  const isGrown = (plant.growthDays ?? 0) >= (findStrain(plant.strainId)?.minVegDaysForFlowering ?? 0);
  const isShort = getDayLength(settings) <= FLOWERING_HOURS;
  return (
    <p className={`text-sm ${isGrown && !isShort ? 'text-amber-700 dark:text-amber-300' : 'text-surface-600 dark:text-surface-300'}`}>
      {!isGrown
        ? 'Растение ещё набирает рост. Зацветёт, когда подрастёт и день станет не длиннее 12 часов.'
        : isShort ? 'Свет подходит для цветения, скоро появятся бутоны.'
        : <>Готово цвести, но день длинный: {getDayLength(settings)} ч. {settings.lightManualOverride === 'on' ? 'Лампа включена вручную, верните её на таймер.' : 'Поставьте таймер на 12 часов.'} <Link to="/settings" className="underline underline-offset-2">Открыть настройки света</Link></>}
    </p>
  );
};
