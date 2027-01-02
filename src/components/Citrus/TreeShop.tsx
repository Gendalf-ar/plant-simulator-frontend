import { CITRUS } from '../../data/citrus';
import { useNotification } from '../../hooks/useNotification';
import { buyTree } from '../../store/citrus';
import { useGameStore } from '../../store/gameStore';
import { formatSpan } from '../../utils/citrusText';
import { Button, Card } from '../UI';

/** Саженцы цитрусовых */
export const TreeShop = ({ onBought }: { onBought: () => void }) => {
  const { level, coins } = useGameStore((s) => s.profile);
  const { success, error } = useNotification();

  return (
    <div className="space-y-3">
      <Card><p className="text-sm text-surface-700 dark:text-surface-200">Дерево живёт у вас месяцами по настоящему времени. Полив нужен раз в два-три дня. Если про него забыть, дерево замрёт, но не погибнет.</p></Card>
      {CITRUS.map((k) => {
        const isOpen = level >= k.level;
        const buy = () => {
          if (!buyTree(k.id)) {
            error('Не получилось купить саженец');
            return;
          }
          success(`${k.name} уже у окна`);
          onBought();
        };
        return (
          <Card key={k.id}>
            <div className={`flex gap-3 ${isOpen ? '' : 'opacity-70'}`}>
              <span className="tile h-20 w-20 shrink-0"><img src={`/images/citrus/fruit-${k.id}.webp`} alt="" className={`h-16 w-16 object-contain ${isOpen ? '' : 'grayscale'}`} /></span>
              <div className="min-w-0 flex-1">
                <h2 className="font-bold text-surface-800 dark:text-surface-100">{k.name}</h2>
                <p className="text-sm text-surface-600 dark:text-surface-300">{k.about}</p>
                <p className="mt-1 text-xs text-surface-500 dark:text-surface-400">Плоды зреют {formatSpan(k.ripenHours)}</p>
              </div>
            </div>
            <Button className="mt-3 w-full" disabled={!isOpen || coins < k.price} onClick={buy}>
              {isOpen ? `Саженец: ${k.price.toLocaleString('ru-RU')} монет` : `Откроется на ${k.level} уровне`}
            </Button>
          </Card>
        );
      })}
    </div>
  );
};
