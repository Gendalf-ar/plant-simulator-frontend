import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getInitData } from '../api/http';
import { ContestBench } from '../components/Contest/ContestBench';
import { ContestTable } from '../components/Contest/ContestTable';
import { Button, Card, Icon, TabBar } from '../components/UI';
import { useNotification } from '../hooks/useNotification';
import { useNow } from '../hooks/useNow';
import { useContestStore, useNewPrizes } from '../store/contestStore';
import { useGameStore } from '../store/gameStore';
import { getStrainName, KIND_NAMES } from '../utils/rosin';

const DAY_MS = 86_400_000;
const formatLeft = (ms: number) => {
  const hours = Math.max(1, Math.ceil(ms / 3_600_000));
  return ms >= DAY_MS ? `${Math.floor(hours / 24)} дн. ${hours % 24} ч` : `${hours} ч`;
};

/** Турнир недели: одинаковое сырьё для всех, несколько попыток и таблица лучших */
export const Contest = () => {
  const { info, failed, refresh } = useContestStore();
  const receiveGift = useGameStore((s) => s.receiveGift);
  const betaMode = useGameStore((s) => s.betaMode);
  const prizes = useNewPrizes();
  const { success } = useNotification();
  const now = useNow();
  const isOver = info !== null && info.endsAt <= now;
  // Когда неделя кончается, сервер присылает новое сырьё и призы
  useEffect(() => void refresh(), [refresh, isOver]);

  return (
    <div className="min-h-screen bg-gradient-green pb-28">
      <div className="max-w-md mx-auto px-4 py-6 space-y-3">
        <div className="flex items-center gap-3">
          <Link to="/workshop?tab=rosin" aria-label="Назад в мастерскую" className="tile w-10 h-10"><Icon name="common.back" size="sm" /></Link>
          <h1 className="page-title">Турнир недели</h1>
        </div>
        {!info ? (
          <Card>
            <p className="text-sm text-surface-600 dark:text-surface-300">
              {!getInitData() ? 'Турнир доступен в Telegram: отжим считает сервер, и ему нужно знать, кто играет.' : failed ? 'Нет связи с сервером.' : 'Загружаем турнир…'}
            </p>
            {failed && <Button size="sm" className="mt-3" onClick={() => void refresh()}>Попробовать снова</Button>}
          </Card>
        ) : (
          <>
            {prizes.map((prize) => (
              <Card key={prize.giftId} className="border-l-4 border-amber-400">
                <p className="font-semibold text-surface-800 dark:text-surface-100">Турнир окончен: вы на {prize.place} месте</p>
                <Button size="sm" variant="reward" className="w-full mt-2" onClick={() => { if (receiveGift(prize.giftId, prize.coins)) success(`Приз получен: +${prize.coins} монет`); }}>
                  Забрать {prize.coins} монет
                </Button>
              </Card>
            ))}
            <Card>
              <p className="font-semibold text-surface-800 dark:text-surface-100">{getStrainName(info.strainId)}: {KIND_NAMES[info.kind].toLowerCase()}, {info.grams} г</p>
              <p className="mt-1 text-sm text-surface-600 dark:text-surface-300">
                Подберите лучший отжим за {info.attempts.length + info.attemptsLeft} попыток. Сырьё у всех одинаково хорошее, но лучшие настройки у каждого свои, поэтому чужие не подойдут.
              </p>
              <p className="mt-2 text-xs text-surface-500 dark:text-surface-400 tabular-nums">
                Призы: {info.placeCoins.join(', ')} монет за первые места и {info.joinCoins} всем участникам. До конца: {formatLeft(info.endsAt - now)}
              </p>
            </Card>
            {betaMode
              ? <Card><p className="text-sm text-surface-700 dark:text-surface-200">Турнир идёт только в обычном саду. Вернуться в него можно в профиле, попытки вас дождутся.</p></Card>
              : <ContestBench key={info.endsAt} info={info} />}
            <ContestTable info={info} />
          </>
        )}
      </div>
      <TabBar />
    </div>
  );
};
