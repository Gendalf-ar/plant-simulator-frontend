import { SCENTS } from '../../config/seeds/scents';
import { SEED_STRAINS } from '../../config/seeds';
import { getTaskReward, getWeek } from '../../data/events';
import { useNotification } from '../../hooks/useNotification';
import { useNow } from '../../hooks/useNow';
import { useGameStore } from '../../store/gameStore';
import { fitsScentOrder, getWeekScent, ORDER_BONUS, ORDER_STRENGTH } from '../../utils/scent';
import { describeBatch, getDryValue, getKind, getStrainName, isFree, ROSIN_NAMES } from '../../utils/rosin';
import { Button, Card } from '../UI';

const TEXT = 'text-sm text-surface-600 dark:text-surface-300';

/** Запах недели: дегустатор берёт одну партию дороже обычного */
export const ScentOrderCard = () => {
  const { batches, rosin, profile, scentOrderWeek, sendScent } = useGameStore();
  const now = useNow();
  const { success } = useNotification();
  const week = getWeek();
  const scent = getWeekScent(week);
  const { name } = SCENTS[scent];
  const isDone = scentOrderWeek === week;
  const items = [
    ...batches.filter((b) => getKind(b) !== 'frozen' && isFree(b, now)).map((b) => ({ ...b, what: describeBatch(b), coins: getDryValue(b) })),
    ...rosin.map((jar) => ({ ...jar, what: ROSIN_NAMES[getKind(jar)] })),
  ].filter((item) => fitsScentOrder(item, week)).sort((a, b) => b.coins - a.coins);
  const strains = SEED_STRAINS.filter((s) => s.aroma?.includes(scent)).sort((a, b) => a.requiredLevel - b.requiredLevel);
  const open = strains.filter((s) => s.requiredLevel <= profile.level);

  return (
    <Card className="mb-3">
      <h2 className="font-semibold text-surface-800 dark:text-surface-100">Запах недели: {name.toLowerCase()}</h2>
      {isDone ? <p className={`mt-1 ${TEXT}`}>Дегустатор Лев доволен. В понедельник он попросит другой запах.</p> : (
        <>
          <p className={`mt-1 ${TEXT}`}>Дегустатор Лев купит одну партию цветов, хэша или розина на {ORDER_BONUS * 100}% дороже. Сила запаха – от {ORDER_STRENGTH}. Ещё он даст {getTaskReward(profile.level).exp} опыта.</p>
          {items.length > 0 ? (
            <ul className="mt-2 space-y-2">
              {items.slice(0, 3).map((item) => (
                <li key={item.id} className="flex items-center gap-2">
                  <span className="min-w-0 flex-1 text-sm text-surface-800 dark:text-surface-100"><b>{getStrainName(item.strainId)}</b><span className="block text-xs text-surface-600 dark:text-surface-300">{item.what}, запах {item.scent}</span></span>
                  <Button size="sm" variant="success" onClick={() => { const coins = sendScent(item.id); if (coins) success(`Дегустатор Лев доволен: +${coins} монет`); }}>+{Math.round(item.coins * (1 + ORDER_BONUS))}</Button>
                </li>
              ))}
            </ul>
          ) : (
            <p className={`mt-2 ${TEXT}`}>{open.length > 0 ? <>Так пахнут: {open.slice(0, 4).map((s) => s.name).join(', ')}.</> : `Первый сорт с таким запахом – ${strains[0].name}, он откроется на ${strains[0].requiredLevel} уровне.`}</p>
          )}
        </>
      )}
    </Card>
  );
};
