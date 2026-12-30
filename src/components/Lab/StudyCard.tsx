import { Link } from 'react-router-dom';
import { findDiscovery } from '../../data/labBook';
import { getBookStatus } from '../../utils/labStudy';
import type { Study } from '../../utils/labStudy';
import type { findGrown } from '../../utils/knowledge';
import { Card } from '../UI';
import { GrownLine } from './GrownLine';

const TEXT = 'text-sm text-surface-700 dark:text-surface-200';
const MUTED = 'text-xs text-surface-500 dark:text-surface-400';

/** Что опыт добавил в книгу открытий. Если ничего – карточки нет */
export const StudyCard = ({ study: { book, opened, proved, isRepeat }, before, grown }: { study: Study; before?: string; grown: ReturnType<typeof findGrown> }) => {
  if (opened.length + proved.length === 0) return null;
  const { rank } = getBookStatus(book);
  return (
    <Card>
      {rank && rank.name !== before && <p className="mb-2 rounded-xl bg-primary-100 p-3 text-sm text-primary-900 dark:bg-primary-900/50 dark:text-primary-100">Новое звание: <b>{rank.name}</b></p>}
      <ul className="space-y-3">
        {[...proved.map((id) => ({ id, isProved: true })), ...opened.map((id) => ({ id, isProved: false }))].map(({ id, isProved }) => {
          const { law, use } = findDiscovery(id)!;
          return (
            <li key={id}>
              <p className="text-xs font-semibold text-primary-700 dark:text-primary-300">{isProved ? 'Закон проверен ✓' : 'Открытие!'}</p>
              <p className="font-semibold text-surface-800 dark:text-surface-100">{law}</p>
              <p className={TEXT}>{use}</p>
            </li>
          );
        })}
      </ul>
      <GrownLine grown={grown} />
      {opened.length > 0 && <p className={`mt-3 ${MUTED}`}>Работает ли это у других? Предскажите то же на другом сорте, и закон станет проверенным.</p>}
      {isRepeat && <p className={`mt-3 ${MUTED}`}>Такой опыт уже есть в журнале, поэтому прогноз не засчитан.</p>}
      <Link to="/lab?tab=book" state={{ toBook: true }} className="mt-3 inline-block py-1 text-sm underline underline-offset-2 text-surface-700 dark:text-surface-200">Книга открытий</Link>
    </Card>
  );
};
