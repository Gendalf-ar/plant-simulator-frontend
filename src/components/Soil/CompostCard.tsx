import { useNow } from '../../hooks/useNow';
import { useGameStore } from '../../store/gameStore';
import { formatMinutes } from '../../utils/growthTime';
import { getCompostHours, MAX_COMPOST, settleCompost } from '../../utils/soilLife';
import { formatLiters } from '../../utils/soil';
import { Card } from '../UI';

/** Куча: бурая снизу, свежая зелень сверху */
const Heap = ({ raw, ready }: { raw: number; ready: number }) => {
  const scale = (liters: number) => Math.sqrt(Math.min(1, liters / 12));
  const dark = scale(ready);
  const green = scale(raw);
  return (
    <svg viewBox="0 0 100 80" aria-hidden="true" className="h-20 w-24 shrink-0">
      <ellipse cx={50} cy={70} rx={42} ry={6} fill="#000" opacity={0.12} />
      <path d="M 14 30 L 18 70 M 86 30 L 82 70" stroke="#8d5826" strokeWidth={6} strokeLinecap="round" />
      {ready >= 0.1 && <path d={`M 19 69 Q 26 ${62 - dark * 26} 50 ${60 - dark * 32} Q 74 ${62 - dark * 26} 81 69 Z`} fill="#4a2f1b" />}
      {raw >= 0.05 && (
        <g transform={`translate(0 ${-(ready >= 0.1 ? dark * 30 : 0)})`}>
          <path d={`M 24 68 Q 32 ${62 - green * 18} 50 ${60 - green * 24} Q 68 ${62 - green * 18} 76 68 Z`} fill="#5f8f3a" />
          {[[34, 62, -35], [50, 56, 10], [65, 62, 40]].map(([x, y, turn]) => <path key={x} d="M -8 0 Q 0 -6 8 0 Q 0 6 -8 0 Z" fill="#86b54c" stroke="#3f6627" strokeWidth={1} transform={`translate(${x} ${y - green * 8}) rotate(${turn})`} />)}
        </g>
      )}
      {[40, 52, 64].map((y) => <path key={y} d={`M 12 ${y} L 88 ${y}`} stroke="#b9793c" strokeWidth={5} strokeLinecap="round" />)}
    </svg>
  );
};

/** Компост: ботва после урожая перепревает сама */
export const CompostCard = () => {
  const now = useNow(30_000);
  const { raw, ready, at } = settleCompost(useGameStore((s) => s.compost), now);
  const hours = getCompostHours({ raw, ready, at });
  const isFull = ready >= MAX_COMPOST - 0.05;
  return (
    <Card className="flex items-center gap-3">
      <Heap raw={raw} ready={ready} />
      <div className="min-w-0 flex-1 text-sm text-surface-700 dark:text-surface-200">
        <h2 className="font-semibold text-surface-800 dark:text-surface-100">Компост</h2>
        {ready >= 0.1 && <p>Готово: <b className="tabular-nums">{formatLiters(ready)}</b></p>}
        {hours !== null && <p>{isFull ? `Ждёт места: ${formatLiters(raw)} ботвы` : `Перепревает: ${formatLiters(raw)}, ещё ${formatMinutes(Math.max(1, Math.round(hours * 60)))}`}</p>}
        {ready < 0.1 && hours === null && <p>Пока пусто. После урожая сюда попадёт ботва.</p>}
        <p className="mt-1 text-xs text-surface-500 dark:text-surface-400">Компост возвращает плодородие вашим смесям.</p>
      </div>
    </Card>
  );
};
