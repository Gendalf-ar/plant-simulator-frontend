import { Link, useLocation } from 'react-router-dom';
import { getHintId, HINTS } from '../../data/hints';
import { useTutorialStep } from '../../hooks/useTutorial';
import { useGameStore } from '../../store/gameStore';

/** Короткая подсказка при первом заходе в раздел. После «Понятно» больше не появится */
export const HintCard = () => {
  const { pathname, search } = useLocation();
  const isLearning = useTutorialStep() !== null;
  const seen = useGameStore((s) => s.seenHints);
  const closeHint = useGameStore((s) => s.closeHint);
  const id = getHintId(pathname, new URLSearchParams(search).get('tab'));
  // В саду новичка уже ведёт обучение
  if (!id || seen.includes(id) || (id === '/' && isLearning)) return null;
  const { title, text, topic } = HINTS[id];

  return (
    <section aria-label="Подсказка" className="mx-4 mt-2 rounded-xl border-2 border-amber-300 bg-amber-50 p-3 dark:border-amber-500 dark:bg-surface-800">
      <h2 className="font-semibold text-surface-800 dark:text-surface-100">{title}</h2>
      <p className="mt-1 text-sm text-surface-600 dark:text-surface-300">{text}</p>
      <div className="mt-2 flex items-center gap-4">
        <button type="button" className="btn rounded-xl px-4 py-2 text-xs" onClick={() => closeHint(id)}>Понятно</button>
        <Link to={`/help?topic=${topic}`} className="py-2 text-xs text-surface-600 underline underline-offset-2 dark:text-surface-300">Подробнее</Link>
      </div>
    </section>
  );
};
