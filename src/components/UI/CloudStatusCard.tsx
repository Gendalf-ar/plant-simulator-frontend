import { useCloudStore } from '../../store/cloudStore';
import type { CloudStatus } from '../../store/cloudStore';
import { formatSavedAt } from '../../utils/formatSavedAt';
import type { IconName } from '../../config/icons';
import { Card } from './Card';
import { Icon } from './Icon';

const STATUS: Record<CloudStatus, { icon: IconName; title: string; text: string }> = {
  off: { icon: 'common.info', title: 'Прогресс только в этом браузере', text: 'Откройте игру в Telegram, чтобы сад был на всех ваших устройствах.' },
  loading: { icon: 'common.info', title: 'Связываемся с сервером…', text: 'Это займёт пару секунд.' },
  saved: { icon: 'common.success', title: 'Прогресс на сервере', text: 'Сад откроется на любом устройстве с вашим Telegram.' },
  offline: { icon: 'common.error', title: 'Нет связи с сервером', text: 'Прогресс пока хранится на этом устройстве. Отправим его, когда связь вернётся.' },
  expired: { icon: 'common.error', title: 'Нужно войти заново', text: 'Закройте игру и откройте её снова из Telegram. Прогресс на этом устройстве цел.' },
  outdated: { icon: 'common.error', title: 'Вышла новая версия игры', text: 'Закройте игру и откройте её снова, чтобы продолжить сохранение.' },
  conflict: { icon: 'common.info', title: 'Прогресс разошёлся', text: 'Выберите, какой сад оставить.' },
  deleted: { icon: 'common.info', title: 'Данные удалены', text: 'Чтобы начать заново, закройте игру и откройте её снова.' },
};

export const CloudStatusCard = () => {
  const status = useCloudStore((s) => s.status);
  const savedAt = useCloudStore((s) => s.savedAt);
  const { icon, title, text } = STATUS[status];

  return (
    <Card className="flex items-start gap-3">
      <Icon name={icon} size="md" />
      <div>
        <p className="font-medium text-surface-800 dark:text-surface-100">{title}</p>
        <p className="text-sm text-surface-500 dark:text-surface-400">{text}</p>
        {status === 'saved' && savedAt && (
          <p className="text-xs text-surface-400 dark:text-surface-500 mt-1">Сохранено {formatSavedAt(savedAt)}</p>
        )}
      </div>
    </Card>
  );
};
