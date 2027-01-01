import { STEPS, THEMES } from '../../data/knowledge';
import { useGameStore } from '../../store/gameStore';
import { getKnowledge } from '../../utils/knowledge';
import type { Learned } from '../../utils/knowledge';
import { Card } from '../UI';

const MUTED = 'text-xs text-surface-500 dark:text-surface-400';

/** Что игрок знает о растениях. От этого зависит, сколько он видит в окне растения */
export const KnowledgeCard = ({ book }: { book: NonNullable<Learned['labBook']> }) => {
  const labRescued = useGameStore((s) => s.labRescued);
  const practice = useGameStore((s) => s.practice);
  const labCases = useGameStore((s) => s.labCases);
  return (
    <Card>
      <h2 className="font-semibold text-surface-800 dark:text-surface-100">Мои знания</h2>
      <p className="mt-1 text-sm text-surface-700 dark:text-surface-200">Чем лучше вы знаете тему, тем больше видите в саду: нажмите на растение, и там будет ответ, что с ним.</p>
      <ul className="mt-2 divide-y divide-surface-100 dark:divide-surface-700">
        {THEMES.map(({ id, name }) => {
          const { step, left } = getKnowledge({ labBook: book, labRescued, practice, labCases }, id);
          return (
            <li key={id} className="py-2.5">
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm font-semibold text-surface-800 dark:text-surface-100">{name}</span>
                <span className="flex items-center gap-1.5 text-xs font-medium text-surface-700 dark:text-surface-200">
                  {STEPS[step].name}
                  <span aria-hidden="true" className="flex gap-1">{STEPS.slice(1).map((s, i) => <span key={s.name} className={`h-2 w-4 rounded-full ${i < step ? 'bg-primary-600' : 'bg-surface-200 dark:bg-surface-600'}`} />)}</span>
                </span>
              </div>
              <p className={`mt-0.5 ${MUTED}`}>Вы {STEPS[step].gives}.{left !== null && ` Шагов до ступени «${STEPS[step + 1].name}»: ${left}.`}</p>
            </li>
          );
        })}
      </ul>
      <details className="mt-1">
        <summary className="cursor-pointer py-1 text-sm text-surface-700 underline underline-offset-2 dark:text-surface-200">Как узнать больше</summary>
        <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-surface-700 dark:text-surface-200">
          <li>Откройте закон в опыте: 1 шаг. Проверьте его на другом сорте: ещё 1.</li>
          <li>Спасите растение в разделе «Больные»: 1 шаг.</li>
          <li>Поймите, что случилось с растением в саду, и помогите ему: 1 шаг. По каждой теме так можно трижды, не чаще раза в день.</li>
          <li>Поймите, что с растением друга, и отправьте ему подсказку. Засчитывается так же, как помощь в своём саду.</li>
        </ul>
      </details>
    </Card>
  );
};
