import { Link } from 'react-router-dom';
import { DecorPicture } from '../components/Decor/DecorPicture';
import { Button, Card, Icon, TabBar } from '../components/UI';
import { findDecor } from '../data/decor';
import { getDaysLeft, getEventSeed, getRepeatCoins, getTaskReward, getWeekEvent, PRIZE_SEEDS, TASKS_FOR_PRIZE } from '../data/events';
import { useNotification } from '../hooks/useNotification';
import { useNow } from '../hooks/useNow';
import { countDoneTasks, isPrizeReady, isTaskDone } from '../store/events';
import type { EventProgress } from '../store/events';
import { useGameStore } from '../store/gameStore';
import { formatDaysLeft } from '../utils/formatDaysLeft';

const TaskList = ({ progress, isPast }: { progress: EventProgress; isPast: boolean }) => {
  const level = useGameStore((s) => s.profile.level);
  const claimEventTask = useGameStore((s) => s.claimEventTask);
  const { success } = useNotification();
  const { tasks } = getWeekEvent(progress.week);
  const claim = (id: string) => {
    const reward = claimEventTask(progress.week, id);
    if (reward) success(`Задание выполнено: +${reward.coins} монет`);
  };

  return (
    <ul>
      {tasks.map(({ id, title, target }) => {
        const count = Math.min(target, progress.done[id] ?? 0);
        const isClaimed = progress.claimed.includes(id);
        const isDone = isTaskDone(progress, id);
        if (isPast && (!isDone || isClaimed)) return null;
        return (
          <li key={id} className="flex items-center gap-3 border-b border-surface-100 py-3 last:border-0 dark:border-surface-700">
            <div className="min-w-0 flex-1">
              <div className="flex justify-between gap-2 text-sm">
                <span className="font-medium text-surface-800 dark:text-surface-100">{title}</span>
                <span className="shrink-0 tabular-nums text-surface-500 dark:text-surface-400">{count} из {target}</span>
              </div>
              <div className="meter mt-1.5 h-2 w-full"><div className="bg-primary-500 transition-all" style={{ width: `${(count / target) * 100}%` }} /></div>
            </div>
            <div className="flex w-20 shrink-0 justify-end">
              {isClaimed ? <Icon name="common.success" size="md" />
                : isDone ? <Button size="sm" variant="success" onClick={() => claim(id)}>Забрать</Button>
                : <span className="flex items-center gap-1 text-sm font-bold tabular-nums text-surface-700 dark:text-surface-200"><Icon name="common.coins" size="sm" /> {getTaskReward(level).coins}</span>}
            </div>
          </li>
        );
      })}
    </ul>
  );
};

const Prize = ({ progress }: { progress: EventProgress }) => {
  const level = useGameStore((s) => s.profile.level);
  const decorOwned = useGameStore((s) => s.decorOwned);
  const claimEventPrize = useGameStore((s) => s.claimEventPrize);
  const { success } = useNotification();
  const event = getWeekEvent(progress.week);
  const item = findDecor(event.prize)!;
  const isClaimed = progress.claimed.includes('prize');
  const isOwned = decorOwned.includes(item.id);
  const claim = () => {
    const reward = claimEventPrize(progress.week);
    if (reward) success(reward.decorId ? `Главный приз ваш: ${item.name}` : `Главный приз: +${reward.coins} монет и семена`);
  };

  return (
    <div className="flex items-center gap-3">
      <span className="tile h-24 w-24 shrink-0 overflow-hidden"><DecorPicture item={item} className="h-full w-full" /></span>
      <div className="min-w-0 flex-1 text-sm text-surface-600 dark:text-surface-300">
        <p className="font-bold text-surface-800 dark:text-surface-100">{item.name}</p>
        {isClaimed ? (
          <>
            <p>Приз получен.</p>
            <Link to="/decor" className="mt-1 inline-block py-1 font-bold text-primary-700 underline underline-offset-2 dark:text-primary-300">Поставить в саду</Link>
          </>
        ) : (
          <>
            <p>{isOwned ? `Уже есть у вас, вместо него ${getRepeatCoins(level)} монет` : 'Украшение для сада, его нельзя купить'}</p>
            <p>и семена «{getEventSeed(event, level).name}» × {PRIZE_SEEDS}</p>
            {isPrizeReady(progress)
              ? <Button size="sm" variant="success" className="mt-2" onClick={claim}>Забрать приз</Button>
              : <p className="mt-1 font-medium text-primary-700 dark:text-primary-300">Заданий выполнено: {countDoneTasks(progress)} из {TASKS_FOR_PRIZE}</p>}
          </>
        )}
      </div>
    </div>
  );
};

/** Событие недели: четыре задания по теме и украшение, которое нельзя купить */
export const WeekEvent = () => {
  const { event, pastEvents } = useGameStore();
  // Чтобы в полночь понедельника страница обновилась сама
  useNow(30_000);
  const { name, about } = getWeekEvent(event.week);

  return (
    <div className="min-h-screen bg-gradient-green pb-28">
      <div className="mx-auto max-w-md space-y-3 px-4 py-6">
        <div className="flex items-center gap-3">
          <Link to="/rewards" aria-label="Назад к наградам" className="tile h-10 w-10 shrink-0"><Icon name="common.back" size="sm" /></Link>
          <div className="min-w-0 flex-1">
            <h1 className="page-title">{name}</h1>
            <p className="text-xs text-surface-600 dark:text-surface-300">Событие недели, {formatDaysLeft(getDaysLeft())}</p>
          </div>
        </div>

        {pastEvents.map((past) => (
          <Card key={past.week} className="border-l-4 border-green-500">
            <h2 className="mb-2 font-semibold text-surface-800 dark:text-surface-100">Награды за прошлое событие «{getWeekEvent(past.week).name}»</h2>
            {isPrizeReady(past) && <Prize progress={past} />}
            <TaskList progress={past} isPast />
          </Card>
        ))}

        <Card>
          <h2 className="mb-2 font-semibold text-surface-800 dark:text-surface-100">Главный приз</h2>
          <Prize progress={event} />
        </Card>
        <Card>
          <h2 className="font-semibold text-surface-800 dark:text-surface-100">Задания</h2>
          <p className="mt-1 text-xs text-surface-500 dark:text-surface-400">{about} Для главного приза хватит любых трёх.</p>
          <TaskList progress={event} isPast={false} />
        </Card>
        <p className="text-center text-xs text-surface-500 dark:text-surface-400">
          С понедельника: {getWeekEvent(event.week + 1).name}. Если не успеете, ничего не потеряете: каждое событие возвращается через восемь недель.
        </p>
      </div>
      <TabBar />
    </div>
  );
};
