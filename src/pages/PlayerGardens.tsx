import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { loadPlayers } from '../api/playersApi';
import type { PlayerRow } from '../api/playersApi';
import { Button, Card, Icon, TabBar } from '../components/UI';
import { Avatar } from '../components/UI/Avatar';

const ORDERS: { id: string; label: string; compare: (a: PlayerRow, b: PlayerRow) => number }[] = [
  { id: 'new', label: 'Недавно играли', compare: (a, b) => b.savedAt - a.savedAt },
  { id: 'level', label: 'По уровню', compare: (a, b) => b.level - a.level || b.harvests - a.harvests },
  { id: 'sick', label: 'Кому плохо', compare: (a, b) => b.sick - a.sick || b.savedAt - a.savedAt },
];

const getSeenText = (ms: number) => {
  const minutes = Math.floor(ms / 60_000);
  if (minutes < 5) return 'играет сейчас';
  if (minutes < 60) return `${minutes} мин назад`;
  if (minutes < 24 * 60) return `${Math.floor(minutes / 60)} ч назад`;
  return `${Math.floor(minutes / 1440)} дн. назад`;
};

/** Сады всех игроков. Данные сервер отдаёт только владельцу игры, и только посмотреть */
export const PlayerGardens = () => {
  const [data, setData] = useState<{ players: PlayerRow[]; now: number } | null>(null);
  const [failed, setFailed] = useState(false);
  const [order, setOrder] = useState(ORDERS[0]);
  const load = useCallback(() => {
    loadPlayers().then((result) => { setData(result); setFailed(false); }, () => setFailed(true));
  }, []);
  useEffect(load, [load]);

  return (
    <div className="min-h-screen bg-gradient-green pb-28">
      <div className="mx-auto max-w-md space-y-3 px-4 py-6">
        <div className="flex items-center gap-3">
          <Link to="/profile" aria-label="Назад в профиль" className="tile h-10 w-10 shrink-0"><Icon name="common.back" size="sm" /></Link>
          <h1 className="page-title">Сады игроков</h1>
        </div>
        {data ? (
          <>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Порядок">
              {ORDERS.map((o) => (
                <button key={o.id} type="button" aria-pressed={order === o} className={`chip ${order === o ? 'chip-active' : ''}`} onClick={() => setOrder(o)}>{o.label}</button>
              ))}
            </div>
            <Card>
              <p className="font-semibold text-surface-800 dark:text-surface-100">Игроков: {data.players.length}</p>
              <ul>
                {[...data.players].sort(order.compare).map((p) => (
                  <li key={p.key} className="border-b border-surface-100 last:border-0 dark:border-surface-700">
                    <Link to={`/players/${p.key}`} className="flex items-center gap-3 py-2" aria-label={`Посмотреть сад: ${p.name}`}>
                      <Avatar name={p.name} frame={null} className="h-9 w-9 text-base" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium text-surface-800 dark:text-surface-100">{p.name}</span>
                        <span className="block text-xs text-surface-600 dark:text-surface-300">Уровень {p.level}, урожаев {p.harvests}, {getSeenText(data.now - p.savedAt)}</span>
                      </span>
                      <span className="shrink-0 text-right text-xs">
                        <span className="block text-surface-700 dark:text-surface-200">{p.plants > 0 ? `растений ${p.plants}` : 'сад пуст'}</span>
                        {p.sick > 0 && <span className="block font-semibold text-amber-800 dark:text-amber-200">плохо: {p.sick}</span>}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>
            <p className="text-center text-xs text-surface-600 dark:text-surface-300">Страницу видите только вы. Здесь можно только смотреть. О том, что создатель игры может заглянуть в сад, игрокам написано в профиле.</p>
          </>
        ) : (
          <Card className="text-center">
            <p className="text-sm text-surface-600 dark:text-surface-300">{failed ? 'Страница недоступна.' : 'Загружаем…'}</p>
            {failed && <Button size="sm" className="mt-2" onClick={load}>Повторить</Button>}
          </Card>
        )}
      </div>
      <TabBar />
    </div>
  );
};
