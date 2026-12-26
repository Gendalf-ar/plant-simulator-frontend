import { useGameStore } from '../../store/gameStore';
import { compareWithEquipped } from '../../utils/compareEquipment';

/** Строка в карточке товара: чем он лучше или хуже того, что уже стоит в саду */
export const CompareLine = ({ itemId }: { itemId: string }) => {
  const selected = useGameStore((s) => s.selectedEquipment);
  const comparison = compareWithEquipped(itemId, selected);
  if (comparison.state === 'none') return null;
  if (comparison.state === 'empty') return <p className="mt-2 text-xs text-surface-500 dark:text-surface-400">Такого в саду пока нет</p>;
  if (comparison.state === 'same') return <p className="mt-2 text-xs font-bold text-primary-700 dark:text-primary-300">Сейчас стоит в саду</p>;
  return (
    <div className="mt-2 text-xs text-surface-500 dark:text-surface-400">
      По сравнению с «{comparison.name}»:
      {comparison.differences.length === 0 ? ' разницы нет' : (
        <ul className="mt-1 flex flex-wrap gap-1.5">
          {comparison.differences.map(({ text, isBetter }) => (
            <li key={text} className={`rounded-full px-2 py-0.5 font-medium ${isBetter ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200' : 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200'}`}>{text}</li>
          ))}
        </ul>
      )}
    </div>
  );
};
