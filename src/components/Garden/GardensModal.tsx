import { useEffect, useState } from 'react';
import { GARDEN_NAMES, GARDEN_STEPS, getNextStep, MAX_GARDEN_NAME } from '../../data/gardens';
import { useNotification } from '../../hooks/useNotification';
import { switchGarden } from '../../services/gardens';
import { useGameStore } from '../../store/gameStore';
import { usePlantStore } from '../../store/plantStore';
import { formatCoins } from '../../utils/formatCoins';
import { getGardenName } from '../../utils/gardens';
import { Button, Icon } from '../UI';

const NOTE = 'text-sm leading-snug text-surface-600 dark:text-surface-300';
const FIELD = 'w-full px-3 py-2 rounded-lg border border-surface-200 dark:border-surface-600 bg-white dark:bg-surface-900 text-sm text-surface-800 dark:text-surface-100 placeholder-surface-400';

const Names = () => {
  const { gardenNames, gardenNow, renameGarden } = useGameStore();
  const { plants, parked } = usePlantStore();
  return (
    <div className="mt-4 space-y-3">
      {([1, 2] as const).map((garden) => (
        <label key={garden} className="block text-sm font-semibold">
          <span className="mb-1 flex justify-between gap-2">
            Сад {garden}
            <span className="font-normal text-surface-500 dark:text-surface-400">{garden === gardenNow ? `вы здесь, растений ${plants.length}` : `растений ${parked.length}`}</span>
          </span>
          <input className={FIELD} defaultValue={gardenNames[garden - 1]} maxLength={MAX_GARDEN_NAME} placeholder={`Название, например ${GARDEN_NAMES[garden - 1]}`} onBlur={(e) => renameGarden(garden, e.target.value)} />
        </label>
      ))}
    </div>
  );
};

/** Второй сад: покупка, расширение, названия и переход */
export const GardensModal = ({ onClose }: { onClose: () => void }) => {
  const { gardenPlaces, gardenNow, gardenNames, profile, buyGardenPlaces } = useGameStore();
  const { success } = useNotification();
  const [isSure, setIsSure] = useState(false);
  const step = getNextStep(gardenPlaces);
  const isLocked = !!step && profile.level < step.level;
  const missing = step ? Math.max(0, step.price - profile.coins) : 0;

  useEffect(() => {
    const close = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [onClose]);

  const buy = () => {
    if (!isSure) return setIsSure(true);
    setIsSure(false);
    if (!buyGardenPlaces()) return;
    success(gardenPlaces ? 'Второй сад стал больше!' : 'Второй сад ваш! Поставьте в него бокс');
    if (!gardenPlaces) {
      switchGarden();
      window.scrollTo({ top: 0 });
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" role="dialog" aria-modal="true" aria-label="Второй сад" onClick={onClose}>
      <div className="max-h-full w-full max-w-sm overflow-y-auto rounded-2xl bg-white p-5 text-surface-800 shadow-2xl dark:bg-surface-800 dark:text-surface-100" onClick={(e) => e.stopPropagation()}>
        <h2 className="text-xl font-bold">{gardenPlaces ? 'Ваши сады' : 'Второй сад'}</h2>
        {gardenPlaces ? <Names /> : (
          <p className={`mt-1 ${NOTE}`}>Отдельное место со своим боксом, климатом и поливом. Удобно держать канну и томаты порознь: каждому свой воздух и свет.</p>
        )}

        <ul className="mt-4 space-y-1.5">
          {GARDEN_STEPS.map((s) => {
            const isBought = gardenPlaces >= s.places;
            return (
              <li key={s.places} className={`flex items-center gap-2 rounded-xl px-3 py-2 text-sm ${s === step ? 'bg-primary-50 dark:bg-primary-900/30' : ''}`}>
                <Icon name={isBought ? 'common.success' : profile.level < s.level ? 'status.lock' : 'equipment.pot'} size="sm" />
                <span className="flex-1 font-semibold">{s.places === GARDEN_STEPS[0].places ? `${s.places} места` : `Всего ${s.places} мест`}</span>
                <span className="text-surface-600 dark:text-surface-300">{isBought ? 'есть' : profile.level < s.level ? `с ${s.level} уровня` : `${s === GARDEN_STEPS[0] ? '' : '+'}${formatCoins(s.price)}`}</span>
              </li>
            );
          })}
        </ul>

        {!gardenPlaces && (
          <ul className={`mt-3 list-disc space-y-1 pl-5 ${NOTE}`}>
            <li>Бокс и приборы нужны свои: одна лампа в двух садах не работает.</li>
            <li>Монеты, семена, инвентарь и мастерская общие.</li>
            <li>Пока вы в одном саду, другой растёт как с закрытой игрой и ничего не теряет.</li>
          </ul>
        )}

        {step && (
          <Button className="mt-4 w-full" disabled={isLocked || missing > 0} onClick={buy}>
            {isLocked ? `Откроется на ${step.level} уровне`
              : missing > 0 ? `Не хватает ${formatCoins(missing)} монет`
              : isSure ? `Точно? Спишется ${formatCoins(step.price)} монет`
              : `${gardenPlaces ? 'Расширить' : 'Купить'} за ${formatCoins(step.price)}`}
          </Button>
        )}
        {gardenPlaces > 0 && (
          <Button className="mt-2 w-full" variant={step ? 'outline' : 'primary'} onClick={() => { switchGarden(); onClose(); window.scrollTo({ top: 0 }); }}>
            Перейти: {getGardenName({ gardenNames }, gardenNow === 1 ? 2 : 1)}
          </Button>
        )}
        <button type="button" className="mt-2 w-full py-2 text-sm text-surface-600 underline dark:text-surface-300" onClick={onClose}>Закрыть</button>
      </div>
    </div>
  );
};
