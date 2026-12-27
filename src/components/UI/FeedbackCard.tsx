import { openLink } from '../../api/http';
import { Button } from './Button';
import { Card } from './Card';

const FEEDBACK_GROUP = 'https://t.me/Plntgamerewiew';

/** Группа, где игроки оставляют отзывы и предложения */
export const FeedbackCard = () => (
  <Card>
    <div className="flex items-center gap-3">
      <div className="flex-1 min-w-0">
        <h2 className="font-semibold text-surface-800 dark:text-surface-100">Есть идея для игры?</h2>
        <p className="mt-0.5 text-sm text-surface-600 dark:text-surface-300">Напишите в группу отзывов, что улучшить.</p>
      </div>
      <Button size="sm" className="shrink-0" onClick={() => openLink(FEEDBACK_GROUP)}>Подписаться</Button>
    </div>
  </Card>
);
