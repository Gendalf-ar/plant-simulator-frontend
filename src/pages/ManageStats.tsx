import { useCallback, useEffect, useState } from 'react';
import { loadStats } from '../api/statsApi';
import type { StatsReport } from '../api/statsApi';
import { DayBars } from '../components/Stats/DayBars';
import { Button, Card, TabBar } from '../components/UI';
import { EQUIPMENT_SHOP } from '../config/equipment';
import { findStrain } from '../config/seeds/registry';
import { formatCoins } from '../utils/formatCoins';

const TEXT = 'text-sm text-surface-700 dark:text-surface-200';
const NOTE = 'mt-2 text-xs text-surface-500 dark:text-surface-300';
const TITLE = 'font-semibold text-surface-800 dark:text-surface-100';

const getItemName = (id: string) => Object.values(EQUIPMENT_SHOP).flat().find((item) => item.id === id)?.name ?? id;
const getShare = ({ back, of }: { back: number; of: number }) => (of > 0 ? `${Math.round((back / of) * 100)}% (${back} из ${of})` : 'пока неизвестно');

const Tile = ({ label, value }: { label: string; value: string | number }) => (
  <div className="rounded-xl bg-surface-50 px-1 py-3 text-center dark:bg-surface-700">
    <p className="whitespace-nowrap text-lg font-bold text-surface-800 dark:text-surface-100">{value}</p>
    <p className="text-xs text-surface-600 dark:text-surface-300">{label}</p>
  </div>
);

/** Полоса со значением справа: длина показывает долю от самого большого */
const Row = ({ label, value, top, note }: { label: string; value: number; top: number; note?: string }) => (
  <li>
    <span className={`flex justify-between gap-3 ${TEXT}`}>
      <span className="min-w-0 break-words">{label}</span>
      <span className="shrink-0 tabular-nums">{value}{note && <span className="text-surface-500 dark:text-surface-300">, {note}</span>}</span>
    </span>
    <span className="mt-0.5 block h-2 rounded-r bg-primary-600 dark:bg-primary-400" style={{ width: `${top > 0 ? (value / top) * 100 : 0}%` }} />
  </li>
);

/** Общие цифры игры. Данные сервер отдаёт только владельцу, имён в них нет */
export const ManageStats = () => {
  const [data, setData] = useState<StatsReport | null>(null);
  const [failed, setFailed] = useState(false);
  const load = useCallback(() => {
    loadStats().then((result) => { setData(result); setFailed(false); }, () => setFailed(true));
  }, []);
  useEffect(load, [load]);

  const pick = (key: 'players' | 'newcomers' | 'harvests' | 'earned' | 'spent') => (data?.days ?? []).map((d) => ({ day: d.day, value: d[key] }));
  const sum = (key: 'earned' | 'spent') => pick(key).reduce((total, { value }) => total + value, 0);
  const topLevel = Math.max(0, ...(data?.levels ?? []).map(({ players }) => players));

  return (
    <div className="min-h-screen bg-gradient-green pb-28">
      <div className="mx-auto max-w-md space-y-4 px-4 py-6">
        <h1 className="page-title">Цифры игры</h1>
        {data ? (
          <>
            <Card>
              <h2 className={TITLE}>Игроки</h2>
              <div className="mt-2 grid grid-cols-3 gap-2">
                <Tile label="всего" value={data.total} />
                <Tile label="за 7 дней" value={data.week} />
                <Tile label="за 30 дней" value={data.month} />
              </div>
              <div className="mt-4 space-y-4">
                <DayBars title="Заходили в игру" days={pick('players')} />
                <DayBars title="Новые игроки" days={pick('newcomers')} />
                <DayBars title="Собрано урожаев" days={pick('harvests')} />
              </div>
              <ul className={`mt-3 space-y-1 ${TEXT}`}>
                <li>Вернулись на следующий день: {getShare(data.nextDay)}</li>
                <li>Вернулись через неделю: {getShare(data.inWeek)}</li>
              </ul>
            </Card>

            <Card>
              <h2 className={TITLE}>Уровни игроков</h2>
              <ul className="mt-2 space-y-2">
                {data.levels.map(({ from, to, players, gone }) => (
                  <Row key={from} label={to === null ? `${from} и выше` : `${from}–${to}`} value={players} top={topLevel} note={gone > 0 ? `ушли ${gone}` : undefined} />
                ))}
              </ul>
              <p className={NOTE}>«Ушли» – не заходили 7 дней. Где их больше всего, там игра надоедает или становится трудной.</p>
            </Card>

            <Card>
              <h2 className={TITLE}>Монеты за 14 дней</h2>
              <div className="mt-2 grid grid-cols-3 gap-2">
                <Tile label="заработано" value={formatCoins(sum('earned'))} />
                <Tile label="потрачено" value={formatCoins(sum('spent'))} />
                <Tile label="у обычного игрока" value={formatCoins(data.medianCoins)} />
              </div>
              <div className="mt-4 space-y-4">
                <DayBars title="Заработано" days={pick('earned')} format={formatCoins} />
                <DayBars title="Потрачено" days={pick('spent')} format={formatCoins} />
              </div>
              <p className={NOTE}>Числа примерные: если игрок заработал и сразу потратил, сервер видит только разницу. Если зарабатывают намного больше, чем тратят, монеты обесцениваются.</p>
            </Card>

            <Card>
              <h2 className={TITLE}>Что купили</h2>
              {data.items.length > 0 ? (
                <ul className="mt-2 space-y-2">{data.items.map(({ id, players }) => <Row key={id} label={getItemName(id)} value={players} top={data.items[0].players} />)}</ul>
              ) : <p className={`mt-1 ${TEXT}`}>Пока ничего.</p>}
              <p className={NOTE}>У скольких игроков есть вещь. Дешёвые вещи и расходники не считаются.</p>
            </Card>

            <Card>
              <h2 className={TITLE}>Сейчас растёт</h2>
              {data.strains.length > 0 ? (
                <ul className="mt-2 space-y-2">{data.strains.map(({ id, count }) => <Row key={id} label={findStrain(id)?.name ?? 'Свой сорт игрока'} value={count} top={data.strains[0].count} />)}</ul>
              ) : <p className={`mt-1 ${TEXT}`}>Сейчас ничего не посажено.</p>}
            </Card>

            <p className="text-center text-xs text-surface-600 dark:text-surface-300">
              {data.cheaters > 0 && `Замечены в накрутке: ${data.cheaters}. `}Только общие числа, без имён. Сутки начинаются в 3 часа ночи по Москве.
            </p>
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
