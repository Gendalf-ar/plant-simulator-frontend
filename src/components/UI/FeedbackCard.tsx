import { Link } from 'react-router-dom';
import { openFeedbackGroup } from '../../api/feedback';
import { Button } from './Button';
import { Card } from './Card';

/** Приглашение в группу отзывов */
export const FeedbackCard = () => (
  <Card>
    <div className="flex items-center gap-3">
      <div className="flex-1 min-w-0">
        <h2 className="font-semibold text-surface-800 dark:text-surface-100">Есть идея для игры?</h2>
        <p className="mt-0.5 text-sm text-surface-600 dark:text-surface-300">Напишите в группу отзывов, что улучшить.</p>
      </div>
      <Button size="sm" className="shrink-0" onClick={openFeedbackGroup}>Подписаться</Button>
    </div>
    <Link to="/report" className="btn btn-outline mt-3 w-full rounded-xl px-3 py-2 text-sm">Сообщить об ошибке</Link>
  </Card>
);
