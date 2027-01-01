import { useEffect, useState } from 'react';
import { useNotification } from '../../hooks/useNotification';
import { deleteMyData } from '../../services/cloudSave';
import { useCloudStore } from '../../store/cloudStore';
import { useContestStore } from '../../store/contestStore';
import { HideNameToggle } from '../Contest/HideNameToggle';
import { Button } from './Button';
import { Card } from './Card';

/** Рассказывает, что хранит сервер, и даёт всё удалить */
export const PrivacyCard = () => {
  const isOff = useCloudStore((s) => s.status === 'off');
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const { error } = useNotification();
  const refreshContest = useContestStore((s) => s.refresh);
  useEffect(() => void refreshContest(), [refreshContest]);

  const handleDelete = async () => {
    setDeleting(true);
    if (await deleteMyData()) return;
    setDeleting(false);
    error('Нет связи с сервером, данные не удалены');
  };

  if (isOff) return null;
  return (
    <Card>
      <details>
        <summary className="font-medium text-surface-800 dark:text-surface-100 cursor-pointer py-1">Мои данные</summary>
        <div className="mt-2 space-y-2 text-sm text-surface-600 dark:text-surface-300">
          <p>На сервере хранятся номер и имя из Telegram, ваш сад, ответ о возрасте, список друзей, время напоминаний, попытки в турнире за последний месяц, первый и последний день в игре и отметка о награде за подписку. Телефон, переписку и контакты игра не видит.</p>
          <p>Другие участники турнира видят ваше имя и результат. Друзья видят имя, уровень, число урожаев и сад.</p>
          <p>Создатель игры может заглянуть в ваш сад, чтобы найти ошибки и настроить баланс. Изменить в нём ничего нельзя, только посмотреть.</p>
          <HideNameToggle />
          {confirming ? (
            <div role="alert" className="space-y-2">
              <p className="font-semibold text-surface-800 dark:text-surface-100">
                Сад, монеты и друзья удалятся навсегда. Из резервных копий они исчезнут в течение двух недель.
              </p>
              <p>Если вы играли и на другом устройстве, не открывайте там игру: она отправит сад на сервер снова.</p>
              <div className="flex gap-2">
                <Button variant="danger" disabled={deleting} onClick={handleDelete}>{deleting ? 'Удаляем…' : 'Удалить навсегда'}</Button>
                <Button variant="outline" disabled={deleting} onClick={() => setConfirming(false)}>Отмена</Button>
              </div>
            </div>
          ) : (
            <Button size="sm" variant="outline" onClick={() => setConfirming(true)}>Удалить мои данные</Button>
          )}
        </div>
      </details>
    </Card>
  );
};
