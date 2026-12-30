import { STEPS } from '../../data/knowledge';
import type { findGrown } from '../../utils/knowledge';

/** Новые ступени знаний и что они дают в саду */
export const GrownLine = ({ grown }: { grown: ReturnType<typeof findGrown> }) => (
  <>
    {grown.map(({ id, name, step }) => (
      <p key={id} role="status" className="mt-3 rounded-xl bg-primary-100 p-3 text-sm text-primary-900 dark:bg-primary-900/50 dark:text-primary-100">
        <b>{name}: {STEPS[step].name.toLowerCase()}.</b> Теперь в саду вы {STEPS[step].gives}.
      </p>
    ))}
  </>
);
