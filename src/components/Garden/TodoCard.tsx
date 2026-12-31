import { Link } from 'react-router-dom';
import { useNow } from '../../hooks/useNow';
import { useReadyRewards } from '../../hooks/useReadyRewards';
import { switchGarden } from '../../services/gardens';
import { usePlantStore } from '../../store/plantStore';
import { useGameStore } from '../../store/gameStore';
import type { PlantState } from '../../types/plant';
import type { PlantNeed } from '../../utils/plantNeeds';
import { getTodo } from '../../utils/todo';
import type { Todo } from '../../utils/todo';

const ROW = 'flex w-full items-center gap-3 py-2 text-left text-sm text-surface-700 dark:text-surface-200';

const Row = ({ todo }: { todo: Todo }) => (
  <>
    <span className="tile h-11 w-11 shrink-0"><img loading="lazy" fetchPriority="low" src={todo.image} alt="" className="h-9 w-9 object-contain" /></span>
    <span className="min-w-0 flex-1">
      <span className="block font-semibold">{todo.title}</span>
      <span className="block text-xs text-surface-500 dark:text-surface-400">{todo.text}</span>
    </span>
    {todo.isReady && <span className="h-2.5 w-2.5 rounded-full bg-amber-400" aria-hidden="true" />}
    <span aria-hidden="true" className="text-surface-400">›</span>
  </>
);

/** Два-три самых полезных дела. Нажатие сразу ведёт к нужному месту */
export const TodoCard = ({ plants, onNeed }: { plants: PlantState[]; onNeed: (plant: PlantState, need: PlantNeed) => void }) => {
  const game = useGameStore();
  const rewards = useReadyRewards();
  const now = useNow();
  const parked = usePlantStore((s) => s.parked);
  const list = getTodo(game, plants, rewards, now, parked);
  const act = (todo: Todo) => {
    if (todo.isElsewhere) {
      switchGarden();
      window.scrollTo({ top: 0 });
    } else if (todo.plant && todo.need) onNeed(todo.plant, todo.need);
  };
  if (list.length === 0) return null;

  return (
    <section aria-label="Что сделать сейчас" className="mt-3 rounded-xl bg-white px-3 pb-1 pt-3 shadow-card dark:bg-surface-800">
      <h2 className="font-bold text-surface-800 dark:text-surface-100">Что сделать сейчас</h2>
      <ul className="mt-1 divide-y divide-surface-100 dark:divide-surface-700">
        {list.map((todo) => (
          <li key={todo.id}>
            {todo.to
              ? <Link to={todo.to} className={ROW}><Row todo={todo} /></Link>
              : <button type="button" className={ROW} onClick={() => act(todo)}><Row todo={todo} /></button>}
          </li>
        ))}
      </ul>
    </section>
  );
};
