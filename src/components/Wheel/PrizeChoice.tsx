import { m as motion } from 'framer-motion';
import { useState } from 'react';
import { BAG } from '../../api/wheelApi';
import { getEquipmentImage } from '../../data/imagePaths';
import { findGear } from '../../data/wheel';
import { shopService } from '../../services/shopService';
import { formatCoins } from '../../utils/formatCoins';
import { CompareLine } from '../Shop/CompareLine';
import { Button, Icon } from '../UI';

interface PrizeChoiceProps {
  options: string[];
  /** Монет в мешке */
  bag: number;
  onChoose: (id: string) => Promise<void>;
}

/** Главный приз: одна вещь из трёх */
export const PrizeChoice = ({ options, bag, onChoose }: PrizeChoiceProps) => {
  const [selected, setSelected] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleTake = async () => {
    if (!selected || busy) return;
    setBusy(true);
    await onChoose(selected);
    setBusy(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" role="dialog" aria-modal="true" aria-label="Главный приз">
      <motion.div
        initial={{ opacity: 0, scale: 0.85 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ type: 'spring', stiffness: 260, damping: 22 }}
        className="flex max-h-full w-full max-w-sm flex-col rounded-2xl bg-white p-4 shadow-2xl dark:bg-surface-800"
      >
        <h2 className="text-center text-xl font-bold text-surface-800 dark:text-surface-100">Главный приз!</h2>
        <p className="text-center text-sm text-surface-600 dark:text-surface-300">Выберите одну вещь, она ваша насовсем</p>
        <div className="-mx-1 mt-3 min-h-0 space-y-2 overflow-y-auto p-1">
          {options.map((id) => {
            const gear = id === BAG ? { name: 'Мешок монет', price: 0 } : findGear(id);
            const item = shopService.getById(id);
            // Без описания магазин подставляет «раздел: название», а название уже видно
            const about = id === BAG ? `${formatCoins(bag)} монет` : item?.description.replace(`: ${item.name}`, '');
            const isSelected = selected === id;
            return (
              <div key={id} className={`rounded-xl ${isSelected ? 'bg-primary-100 ring-2 ring-primary-500 dark:bg-primary-900/40' : 'bg-surface-100 dark:bg-surface-700'}`}>
                <button
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setSelected(id)}
                  className="flex w-full items-center gap-3 rounded-xl p-2 text-left"
                >
                  <span className="tile h-16 w-16 shrink-0">
                    {id === BAG ? <Icon name="common.coins" size="xl" /> : <img src={getEquipmentImage(id)} alt="" className="h-14 w-14 object-contain" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-bold text-surface-800 dark:text-surface-100">{gear?.name ?? id}</span>
                    <span className="line-clamp-2 text-xs text-surface-600 dark:text-surface-300">{about}</span>
                    {!!gear?.price && <span className="mt-0.5 block text-xs font-medium text-amber-700 dark:text-amber-300">В магазине {formatCoins(gear.price)}</span>}
                  </span>
                </button>
                {isSelected && id !== BAG && <div className="-mt-2 px-3 pb-3"><CompareLine itemId={id} /></div>}
              </div>
            );
          })}
        </div>
        <Button variant="success" size="lg" className="mt-3 w-full" disabled={!selected || busy} onClick={() => void handleTake()}>
          {busy ? 'Забираем…' : selected ? 'Забрать' : 'Выберите вещь'}
        </Button>
      </motion.div>
    </div>
  );
};
