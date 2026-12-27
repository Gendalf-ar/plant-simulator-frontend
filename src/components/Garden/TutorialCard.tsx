import { Link } from 'react-router-dom';
import { TUTORIAL_STEPS, TUTORIAL_TEXT } from '../../data/tutorial';
import type { TutorialStep } from '../../data/tutorial';
import { useGameStore } from '../../store/gameStore';

/** Подсказка для новичка: что сделать сейчас */
export const TutorialCard = ({ step }: { step: TutorialStep }) => {
  const skipTutorial = useGameStore((s) => s.skipTutorial);
  const index = TUTORIAL_STEPS.indexOf(step);
  const { title, text, topic } = TUTORIAL_TEXT[step];

  return (
    <section
      aria-label="Обучение"
      className="mb-3 rounded-xl bg-amber-50 dark:bg-surface-800 border-2 border-amber-300 dark:border-amber-500 p-3"
    >
      <div className="flex items-start justify-between gap-3">
        <h2 className="font-semibold text-surface-800 dark:text-surface-100" aria-live="polite">{title}</h2>
        <button
          type="button"
          onClick={skipTutorial}
          className="shrink-0 text-xs text-surface-600 dark:text-surface-300 underline underline-offset-2 py-1"
        >
          Пропустить
        </button>
      </div>
      <p className="text-sm text-surface-600 dark:text-surface-300 mt-1">{text} <Link to={`/help?topic=${topic}`} className="underline underline-offset-2">Подробнее</Link></p>
      <div className="flex gap-1 mt-2" role="img" aria-label={`Шаг ${index + 1} из ${TUTORIAL_STEPS.length}`}>
        {TUTORIAL_STEPS.map((id, i) => (
          <span key={id} className={`h-1.5 flex-1 rounded-full ${i <= index ? 'bg-amber-400' : 'bg-amber-200 dark:bg-surface-600'}`} />
        ))}
      </div>
    </section>
  );
};
