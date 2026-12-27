import { useState } from 'react';
import { useNotification } from '../../hooks/useNotification';
import { useGameStore } from '../../store/gameStore';
import { usePlantStore } from '../../store/plantStore';
import type { PlantState } from '../../types/plant';
import { ALL_SHOOTS, canTie, getHealingDays, getShoots, getTopOffer, TRAINING_LEVEL } from '../../utils/training';
import { Button } from '../UI';

const percent = (value: number) => `${value > 0 ? '+' : '−'}${Math.abs(value)}%`;

const Row = ({ title, text, button, isRisky = false, onClick }: { title: string; text: string; button?: string; isRisky?: boolean; onClick?: () => void }) => (
  <li className="flex items-center gap-3 text-sm text-surface-800 dark:text-surface-100">
    <span className="min-w-0 flex-1">
      <span className="block font-medium leading-tight">{title}</span>
      <span className="block text-xs text-surface-600 dark:text-surface-300">{text}</span>
    </span>
    {button && <Button size="sm" variant={isRisky ? 'outline' : 'success'} onClick={onClick}>{button}</Button>}
  </li>
);

/** Формировка куста: прищипка и подвязка канны, пасынки томата */
export const TrainingBlock = ({ plant }: { plant: PlantState }) => {
  const level = useGameStore((s) => s.profile.level);
  const trainPlant = usePlantStore((s) => s.trainPlant);
  const { success } = useNotification();
  const [isAsking, setIsAsking] = useState(false);
  const training = plant.training;
  const total = training?.crop ?? 0;
  const top = getTopOffer(plant);
  const shoots = getShoots(plant);
  const isHealing = getHealingDays(plant) > 0;
  const waitsShoots = plant.variety === 'tomato' && !shoots.count && (training?.shoots ?? 0) < ALL_SHOOTS && (plant.stage === 'vegetative' || plant.stage === 'flowering');
  if (level < TRAINING_LEVEL || !(training || top || canTie(plant) || shoots.count || waitsShoots)) return null;

  const handleTop = () => {
    if (!top) return;
    // Во вред себе куст режут только после вопроса
    if (top.crop < 0 && !isAsking) return setIsAsking(true);
    setIsAsking(false);
    if (trainPlant(plant.plantId, 'top')) success('Верхушка прищипнута');
  };
  return (
    <section className="rounded-xl bg-surface-50 p-3 dark:bg-surface-700">
      <div className="flex items-baseline justify-between gap-2 text-sm text-surface-700 dark:text-surface-200">
        <h3 className="font-bold">Формировка куста</h3>
        {total !== 0 && <span className="tabular-nums">урожай {percent(total)}</span>}
      </div>
      <ul className="mt-2 space-y-2.5">
        {isHealing && <Row title="Куст заживает" text="После прищипки он пока растёт вдвое медленнее." />}
        {top && <Row title={`Прищипка верхушки: ${percent(top.crop)}`} text={top.advice} isRisky={top.crop < 0} button={isAsking ? 'Всё равно срезать' : 'Прищипнуть'} onClick={handleTop} />}
        {canTie(plant) && <Row title="Подвязка веток: +6%" text="Свет достанется всему кусту. Рост не замедлится." button="Подвязать" onClick={() => { if (trainPlant(plant.plantId, 'tie')) success('Ветки подвязаны'); }} />}
        {training?.tied && <Row title="Ветки подвязаны" text="Куст раскрыт, свет попадает и на нижние ветки." />}
        {shoots.count > 0 && <Row title={`Пасынки: ${shoots.count}, урожай ${percent(shoots.crop)}`} text="Лишние побеги забирают силы у плодов. Чем раньше их убрать, тем больше урожай." button="Убрать" onClick={() => { if (trainPlant(plant.plantId, 'shoots')) success('Пасынки убраны'); }} />}
        {!!training?.shoots && !shoots.count && !waitsShoots && <Row title="Пасынки убраны" text="Все силы достаются плодам." />}
        {waitsShoots && <Row title="Пасынков пока нет" text="Они появятся, когда куст подрастёт. Убирайте их маленькими." />}
      </ul>
    </section>
  );
};
