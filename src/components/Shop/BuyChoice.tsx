import { shopService } from '../../services/shopService';
import { useGameStore } from '../../store/gameStore';
import { usePlantStore } from '../../store/plantStore';
import { getEquipSlot, SLOT_KEYS } from '../../utils/equipSlot';
import { formatCoins } from '../../utils/formatCoins';
import { blocksBox } from '../../utils/neighbors';
import { Button } from '../UI';

interface BuyChoiceProps {
  itemId: string;
  price: number;
  onBuy: (isEquip: boolean) => void;
  onClose: () => void;
}

/** Просто купить или сразу поставить в сад */
export const BuyChoice = ({ itemId, price, onBuy, onClose }: BuyChoiceProps) => {
  const slot = getEquipSlot(itemId);
  const current = useGameStore((s) => (slot ? (s.selectedEquipment as unknown as Record<string, string | null>)[SLOT_KEYS[slot]] : null));
  const plants = usePlantStore((s) => s.plants);
  const item = shopService.getById(itemId);
  if (!item) return null;
  const isBlocked = slot === 'box' && blocksBox(plants, itemId);
  const currentName = current ? shopService.getById(current)?.name : undefined;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" role="dialog" aria-modal="true" aria-label="Как купить">
      <div className="bg-white dark:bg-surface-800 rounded-2xl w-full max-w-sm p-5 shadow-2xl max-h-full overflow-y-auto">
        <h2 className="text-lg font-bold text-surface-800 dark:text-surface-100">{item.name}</h2>
        <p className="text-sm text-surface-600 dark:text-surface-300 mt-1">Цена: {formatCoins(price)} монет.{currentName && ` Сейчас экипировано: ${currentName}. При замене останется в инвентаре.`}</p>
        {isBlocked && <p className="text-sm text-surface-600 dark:text-surface-300 mt-1">Экипировать пока нельзя: в саду растёт подсолнух, в гроубоксе он не поместится.</p>}
        <div className="mt-4 space-y-2">
          <Button className="w-full" disabled={isBlocked} onClick={() => onBuy(true)}>Купить и экипировать</Button>
          <Button variant="outline" className="w-full" onClick={() => onBuy(false)}>Просто купить</Button>
          <button type="button" className="w-full py-2 text-sm text-surface-600 underline dark:text-surface-300" onClick={onClose}>Отмена</button>
        </div>
      </div>
    </div>
  );
};
