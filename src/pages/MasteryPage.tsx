import { Link } from 'react-router-dom';
import { Button, Card, Icon, TabBar } from '../components/UI';
import { getMasteryBonus, getMasteryPrice, MASTERY, MASTERY_LEVEL, MAX_RANK } from '../data/mastery';
import { useNotification } from '../hooks/useNotification';
import { useGameStore } from '../store/gameStore';
import { formatCoins } from '../utils/formatCoins';

/** Сколько следующих цен показать под кнопкой, чтобы было видно, как они растут */
const PRICES_AHEAD = 3;

/** Постоянные прибавки за монеты: куда вкладывать доход, когда оборудование уже куплено */
export const MasteryPage = () => {
  const { mastery, buyMastery, profile } = useGameStore();
  const { success } = useNotification();
  const isOpen = profile.level >= MASTERY_LEVEL;

  return (
    <div className="min-h-screen bg-gradient-green pb-28">
      <div className="max-w-md mx-auto px-4 py-6 text-surface-800 dark:text-surface-100">
        <div className="flex items-center gap-3 mb-3">
          <Link to="/rewards" aria-label="Назад к наградам" className="tile w-10 h-10"><Icon name="common.back" size="sm" /></Link>
          <h1 className="page-title flex-1">Мастерство</h1>
          <span className="text-sm font-bold tabular-nums bg-white dark:bg-surface-800 pl-1.5 pr-3 py-1.5 rounded-full shadow-card flex items-center gap-1">
            <Icon name="common.coins" size="md" className="-my-1" /> {formatCoins(profile.coins)}
          </span>
        </div>
        <p className="mb-4 text-sm text-surface-700 dark:text-surface-200">
          {isOpen ? 'Прибавки остаются навсегда. Каждая следующая ступень дороже.' : `Откроется на ${MASTERY_LEVEL} уровне. Прибавки покупаются за монеты и остаются навсегда. Каждая следующая ступень дороже.`}
        </p>

        <ul className="space-y-3">
          {MASTERY.map(({ id, name, effect, step }) => {
            const rank = mastery[id] ?? 0;
            const price = getMasteryPrice(rank);
            const isMax = rank >= MAX_RANK;
            const ahead = Array.from({ length: Math.min(PRICES_AHEAD, MAX_RANK - rank - 1) }, (_, i) => formatCoins(getMasteryPrice(rank + 1 + i)));
            return (
              <li key={id}>
                <Card>
                  <div className="flex items-baseline justify-between gap-3">
                    <h2 className="font-bold">{name}</h2>
                    <span className="text-xs tabular-nums text-surface-500 dark:text-surface-400">{rank} из {MAX_RANK}</span>
                  </div>
                  <p className="mt-1 text-sm">
                    Сейчас +{Math.round((getMasteryBonus(mastery, id) - 1) * 100)}% {effect}
                    {!isMax && `, ступень добавит ещё ${Math.round(step * 100)}%`}
                  </p>
                  <div className="meter mt-2 h-2 w-full"><div className="bg-primary-500" style={{ width: `${(rank / MAX_RANK) * 100}%` }} /></div>
                  {isMax ? <p className="mt-3 text-sm font-bold text-primary-700 dark:text-primary-300">Освоено полностью</p> : (
                    <>
                    <Button
                      size="sm"
                      className="mt-3"
                      disabled={!isOpen || profile.coins < price}
                      onClick={() => { if (buyMastery(id)) success(`${name}: ступень ${rank + 1}`); }}
                    >
                      Улучшить за {formatCoins(price)}
                    </Button>
                    {ahead.length > 0 && <p className="mt-2 text-xs tabular-nums text-surface-500 dark:text-surface-400">Дальше: {ahead.join(' → ')}</p>}
                    </>
                  )}
                </Card>
              </li>
            );
          })}
        </ul>
      </div>
      <TabBar />
    </div>
  );
};
