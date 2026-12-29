import { useCallback, useEffect, useState } from 'react';
import { getAdImage, loadManagedAds, removeAd, saveAd, saveSchedule } from '../api/adsApi';
import type { AdInput, AdSchedule, ManagedAd } from '../api/adsApi';
import { AdForm } from '../components/Ads/AdForm';
import { ScheduleCard } from '../components/Ads/ScheduleCard';
import { Button, Card, TabBar } from '../components/UI';
import { useNotification } from '../hooks/useNotification';

/** Сервер считает дни по Гринвичу */
const isOver = (ad: ManagedAd) => ad.until !== null && ad.until < new Date().toISOString().slice(0, 10);
const describeStatus = (ad: ManagedAd) => (!ad.active ? 'Остановлено' : isOver(ad) ? 'Срок закончился' : 'Показывается');
const describeUntil = (until: string) => until.split('-').reverse().join('.');

interface AdRowProps {
  ad: ManagedAd;
  busy: boolean;
  onEdit: () => void;
  onToggle: () => void;
  onRemove: () => void;
}

const AdRow = ({ ad, busy, onEdit, onToggle, onRemove }: AdRowProps) => {
  const [confirming, setConfirming] = useState(false);
  const image = getAdImage(ad);
  return (
    <Card>
      <div className="flex gap-3">
        {image && <img src={image} alt="" className="w-14 h-14 shrink-0 rounded-xl object-cover" />}
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-surface-800 dark:text-surface-100 break-words">{ad.title}</p>
          <p className="text-xs text-surface-600 dark:text-surface-300">
            {describeStatus(ad)}, {ad.position === 'top' ? 'сверху' : 'снизу'}{ad.until && `, до ${describeUntil(ad.until)}`}
          </p>
          <p className="text-xs text-surface-500 dark:text-surface-400 break-all">{ad.url}</p>
        </div>
      </div>
      <dl className="grid grid-cols-2 gap-2 mt-3 text-xs text-surface-600 dark:text-surface-300">
        <div><dt>За 7 дней</dt><dd className="font-semibold tabular-nums">Показов: {ad.weekShows}, переходов: {ad.weekClicks}</dd></div>
        <div><dt>За всё время</dt><dd className="font-semibold tabular-nums">Показов: {ad.shows}, переходов: {ad.clicks}</dd></div>
      </dl>
      {confirming ? (
        <div role="alert" className="mt-3 space-y-2">
          <p className="text-sm text-surface-700 dark:text-surface-200">Удалить объявление вместе с его статистикой?</p>
          <div className="flex gap-2">
            <Button size="sm" variant="danger" disabled={busy} onClick={onRemove}>Удалить</Button>
            <Button size="sm" variant="outline" disabled={busy} onClick={() => setConfirming(false)}>Отмена</Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2 mt-3">
          <Button size="sm" disabled={busy} onClick={onEdit}>Изменить</Button>
          <Button size="sm" variant="outline" disabled={busy} onClick={onToggle}>{ad.active ? 'Остановить' : 'Включить'}</Button>
          <Button size="sm" variant="outline" disabled={busy} onClick={() => setConfirming(true)}>Удалить</Button>
        </div>
      )}
    </Card>
  );
};

/** Управление рекламой. Данные сервер отдаёт только владельцу игры */
export const ManageAds = () => {
  const [ads, setAds] = useState<ManagedAd[] | null>(null);
  const [schedule, setSchedule] = useState<AdSchedule | null>(null);
  const [failed, setFailed] = useState(false);
  const [editing, setEditing] = useState<ManagedAd | 'new' | null>(null);
  const [busy, setBusy] = useState(false);
  const { success, error } = useNotification();

  const load = useCallback(() => {
    loadManagedAds().then(
      (loaded) => {
        setAds(loaded.ads);
        setSchedule(loaded.schedule ?? null);
        setFailed(false);
      },
      () => setFailed(true)
    );
  }, []);
  useEffect(load, [load]);

  const run = async (action: () => Promise<void>, message: string): Promise<boolean> => {
    setBusy(true);
    try {
      await action();
      success(message);
      return true;
    } catch {
      error('Сервер не принял изменения. Проверьте связь и попробуйте ещё раз');
      return false;
    } finally {
      setBusy(false);
    }
  };

  const handleSave = async (input: AdInput) => {
    const saved = await run(async () => setAds(await saveAd(editing === 'new' ? null : editing!.id, input)), 'Объявление сохранено');
    if (saved) setEditing(null);
    return saved;
  };
  const handleToggle = ({ title, text, button, url, position, legal, until, active, id }: ManagedAd) =>
    run(async () => setAds(await saveAd(id, { title, text, button, url, position, legal, until, active: !active })), active ? 'Показ остановлен' : 'Показ включён');

  return (
    <div className="min-h-screen bg-gradient-green pb-28">
      <div className="max-w-md mx-auto px-4 py-6 space-y-4">
        <h1 className="page-title">Реклама</h1>
        {editing ? (
          <AdForm key={editing === 'new' ? 'new' : editing.id} ad={editing === 'new' ? null : editing} onSave={handleSave} onCancel={() => setEditing(null)} />
        ) : ads ? (
          <>
            <Button className="w-full" onClick={() => setEditing('new')}>Добавить объявление</Button>
            {schedule && <ScheduleCard schedule={schedule} busy={busy} onChange={(next) => void run(async () => setSchedule(await saveSchedule(next)), 'Частота сохранена')} />}
            <p className="text-sm text-surface-600 dark:text-surface-300">
              Ваши собственные показы и переходы не считаются.
            </p>
            {ads.length === 0 && <Card><p className="text-sm text-surface-600 dark:text-surface-300">Объявлений пока нет.</p></Card>}
            {ads.map((ad) => (
              <AdRow
                key={ad.id}
                ad={ad}
                busy={busy}
                onEdit={() => setEditing(ad)}
                onToggle={() => void handleToggle(ad)}
                onRemove={() => void run(async () => setAds(await removeAd(ad.id)), 'Объявление удалено')}
              />
            ))}
          </>
        ) : (
          <Card className="text-center">
            <p className="text-sm text-surface-600 dark:text-surface-300">{failed ? 'Страница недоступна.' : 'Загружаем объявления…'}</p>
            {failed && <Button size="sm" className="mt-2" onClick={load}>Повторить</Button>}
          </Card>
        )}
      </div>
      <TabBar />
    </div>
  );
};
