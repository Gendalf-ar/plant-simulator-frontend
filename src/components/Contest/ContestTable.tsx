import type { ContestInfo, ContestRow } from '../../api/contestApi';
import { Card } from '../UI';
import { HideNameToggle } from './HideNameToggle';

const MEDALS = ['bg-amber-300 text-amber-950', 'bg-slate-300 text-slate-900', 'bg-orange-300 text-orange-950'];

const Row = ({ row }: { row: ContestRow }) => (
  <li className={`flex items-center gap-3 rounded-xl px-2 py-1.5 text-sm ${row.isMe ? 'bg-primary-100 dark:bg-primary-900/40 font-bold' : ''}`}>
    <span className={`w-8 h-8 shrink-0 rounded-full flex items-center justify-center font-bold tabular-nums ${MEDALS[row.place - 1] ?? 'bg-surface-100 dark:bg-surface-700'}`}>{row.place}</span>
    <span className="flex-1 min-w-0 truncate">{row.name ?? 'Имя скрыто'}{row.isMe && ' (вы)'}</span>
    <span className="tabular-nums">{row.quality.toLocaleString('ru-RU')}%</span>
  </li>
);

export const ContestTable = ({ info }: { info: ContestInfo }) => {
  const isBelowTop = info.me && !info.top.some((row) => row.isMe);
  return (
    <Card className="text-surface-800 dark:text-surface-100">
      <h2 className="font-semibold">Таблица недели</h2>
      {info.players === 0 ? (
        <p className="mt-2 text-sm text-surface-600 dark:text-surface-300">Пока никто не отжимал. Первое место свободно.</p>
      ) : (
        <>
          <p className="text-xs text-surface-500 dark:text-surface-400">Участников: {info.players}. При равном качестве выше тот, кому хватило меньше попыток.</p>
          <ol className="mt-2 space-y-1">
            {info.top.map((row) => <Row key={row.place} row={row} />)}
            {isBelowTop && <Row row={info.me!} />}
          </ol>
        </>
      )}
      <div className="mt-3 pt-2 border-t border-surface-100 dark:border-surface-700"><HideNameToggle /></div>
    </Card>
  );
};
