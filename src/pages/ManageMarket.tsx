import { useCallback, useEffect, useState } from 'react';
import { judgeStrain, loadMarketReport, setMarketOpen, setMarketTester, setSeedsOpen } from '../api/marketApi';
import type { MarketReport } from '../api/marketApi';
import { MarketLink } from '../components/Market/MarketLink';
import { Button, Card, TabBar } from '../components/UI';
import { useNotification } from '../hooks/useNotification';
import { useMarketStore } from '../store/marketStore';
import { formatCoins } from '../utils/formatCoins';

const TEXT = 'text-sm text-surface-700 dark:text-surface-200';
const TITLE = 'font-semibold text-surface-800 dark:text-surface-100';

/** Выключатель барахолки. Данные сервер отдаёт только владельцу игры */
export const ManageMarket = () => {
  const [data, setData] = useState<MarketReport | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const { success, error } = useNotification();
  const refreshMarket = useMarketStore((s) => s.refresh);

  const load = useCallback(() => {
    loadMarketReport().then(
      (result) => {
        setData(result);
        setFailed(false);
      },
      () => setFailed(true)
    );
  }, []);
  useEffect(load, [load]);

  const run = async (action: () => Promise<MarketReport>, message: string) => {
    setBusy(true);
    try {
      setData(await action());
      setConfirming(false);
      success(message);
      void refreshMarket();
    } catch {
      error('Сервер не принял изменения. Проверьте связь и попробуйте ещё раз');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-green pb-28">
      <div className="mx-auto max-w-md space-y-4 px-4 py-6">
        <h1 className="page-title">Управление барахолкой</h1>
        {data ? (
          <>
            <MarketLink />
            <Card>
              <h2 className={TITLE}>{data.isOpen ? 'Открыта для всех' : 'Закрыта'}</h2>
              <p className={`mt-1 ${TEXT}`}>{data.isOpen
                ? 'Если закрыть, все лоты сразу вернутся хозяевам.'
                : 'Игроки видят замочек и окно Coming soon. Торговать могут только вы и друзья из списка ниже.'}</p>
              <div className="mt-3 flex gap-2">
                {confirming ? (
                  <>
                    <Button size="sm" variant={data.isOpen ? 'danger' : 'success'} disabled={busy} onClick={() => void run(() => setMarketOpen(!data.isOpen), data.isOpen ? 'Барахолка закрыта' : 'Барахолка открыта')}>{data.isOpen ? 'Да, закрыть' : 'Да, открыть всем'}</Button>
                    <Button size="sm" variant="outline" disabled={busy} onClick={() => setConfirming(false)}>Отмена</Button>
                  </>
                ) : <Button size="sm" variant="outline" disabled={busy} onClick={() => setConfirming(true)}>{data.isOpen ? 'Закрыть' : 'Открыть для всех'}</Button>}
              </div>
            </Card>

            <Card>
              <h2 className={TITLE}>{data.isSeedsOpen ? 'Семена своих сортов продаются' : 'Семена своих сортов не продаются'}</h2>
              <p className={`mt-1 ${TEXT}`}>{data.isSeedsOpen
                ? 'Если запретить, пакеты семян сразу вернутся хозяевам. Оборудование останется на прилавке.'
                : 'Когда барахолка откроется, на ней будет только оборудование. Пока она закрыта, вы и проверяющие можете продавать семена и так.'}</p>
              <Button size="sm" variant="outline" className="mt-3" disabled={busy} onClick={() => void run(() => setSeedsOpen(!data.isSeedsOpen), data.isSeedsOpen ? 'Семена больше не продаются' : 'Семена можно продавать')}>{data.isSeedsOpen ? 'Запретить' : 'Разрешить'}</Button>
            </Card>

            {(data.complaints.length > 0 || data.hidden.length > 0) && (
              <Card>
                <h2 className={TITLE}>Жалобы на названия сортов</h2>
                <ul className="mt-2 space-y-3">
                  {data.complaints.map(({ itemId, name, parents, count }) => (
                    <li key={itemId} className={TEXT}>
                      <p className="break-words"><b>{name}</b>. Жалоб: {count}. Предки: {parents.join(' и ')}</p>
                      <div className="mt-1 flex gap-2">
                        <Button size="sm" variant="danger" disabled={busy} onClick={() => void run(() => judgeStrain(itemId, true), 'Сорт убран с прилавка')}>Убрать</Button>
                        <Button size="sm" variant="outline" disabled={busy} onClick={() => void run(() => judgeStrain(itemId, false), 'Сорт остаётся на прилавке')}>Оставить</Button>
                      </div>
                    </li>
                  ))}
                  {data.hidden.map(({ itemId, name }) => (
                    <li key={itemId} className={`flex items-center justify-between gap-3 ${TEXT}`}>
                      <span className="min-w-0 break-words">Убран: {name}</span>
                      <Button size="sm" variant="outline" disabled={busy} ariaLabel={`Вернуть: ${name}`} onClick={() => void run(() => judgeStrain(itemId, false), 'Сорт снова можно продавать')}>Вернуть</Button>
                    </li>
                  ))}
                </ul>
              </Card>
            )}

            <Card>
              <h2 className={TITLE}>Проверяющие</h2>
              {data.friends.length > 0 ? (
                <ul className="mt-2 space-y-2">
                  {data.friends.map((friend) => (
                    <li key={friend.id} className={`flex items-center justify-between gap-3 ${TEXT}`}>
                      <span className="min-w-0 break-words">{friend.name}</span>
                      <Button size="sm" variant={friend.isTester ? 'outline' : 'primary'} disabled={busy} ariaLabel={`${friend.isTester ? 'Убрать' : 'Пустить'}: ${friend.name}`}
                        onClick={() => void run(() => setMarketTester(friend.id, !friend.isTester), friend.isTester ? 'Доступ закрыт' : 'Доступ открыт')}>{friend.isTester ? 'Убрать' : 'Пустить'}</Button>
                    </li>
                  ))}
                </ul>
              ) : <p className={`mt-1 ${TEXT}`}>Пустить можно друга по игре. Отправьте второму аккаунту приглашение из раздела «Награды», и он появится здесь.</p>}
            </Card>

            <Card>
              <h2 className={TITLE}>За 7 дней</h2>
              <ul className={`mt-1 space-y-1 ${TEXT}`}>
                <li>Сделок: {data.deals} на {formatCoins(data.coins)}</li>
                <li>Монет исчезло: {formatCoins(data.burned)}</li>
                <li>Лотов на прилавке: {data.lots}</li>
                <li>Торговля закрыта за вещи ниоткуда: {data.blocked}</li>
              </ul>
              {data.pairs.length > 0 && (
                <>
                  <h3 className={`mt-3 text-sm ${TITLE}`}>Часто торгуют между собой</h3>
                  <ul className={`mt-1 space-y-1 ${TEXT}`}>
                    {data.pairs.map(({ names, deals }) => <li key={names.join()} className="break-words">{names.join(' и ')}: {deals} за 30 дней</li>)}
                  </ul>
                </>
              )}
            </Card>
          </>
        ) : (
          <Card className="text-center">
            <p className="text-sm text-surface-600 dark:text-surface-300">{failed ? 'Страница недоступна.' : 'Загружаем…'}</p>
            {failed && <Button size="sm" className="mt-2" onClick={load}>Повторить</Button>}
          </Card>
        )}
      </div>
      <TabBar />
    </div>
  );
};
