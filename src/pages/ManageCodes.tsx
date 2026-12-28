import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { BETA_CODE, createCode, loadCodes, removeCode } from '../api/rarityApi';
import type { GiftCode, GiftCodeInput, GiftCodes } from '../api/rarityApi';
import { Button, Card, TabBar } from '../components/UI';
import { NumberStepper } from '../components/UI/NumberStepper';
import { describeRarity } from '../data/rarity';
import { useNotification } from '../hooks/useNotification';

const NEW_CODE: GiftCodeInput = { itemId: null, tokens: 10, uses: 1, note: '' };
const describe = ({ id, kind }: GiftCodes['items'][number]) => (kind === BETA_CODE ? 'Бета-режим: 25 уровень и 10 000 000 монет' : describeRarity(id, kind)?.name ?? id);
const formatCode = (code: string) => `${code.slice(0, 4)}-${code.slice(4)}`;

const CodeRow = ({ item, gift, busy, onRemove }: { item: GiftCode; gift: string; busy: boolean; onRemove: () => void }) => {
  const [confirming, setConfirming] = useState(false);
  const { success, error } = useNotification();
  const code = formatCode(item.code);
  const isOver = item.used >= item.uses;
  const copy = () => navigator.clipboard.writeText(code).then(() => success('Код скопирован'), () => error('Не получилось. Скопируйте код вручную'));
  return (
    <Card>
      <p className={`select-all text-lg font-bold tracking-widest text-surface-800 dark:text-surface-100 ${isOver ? 'line-through opacity-60' : ''}`}>{code}</p>
      <p className="text-sm text-surface-700 dark:text-surface-200">{gift}</p>
      {item.note && <p className="break-words text-sm text-surface-600 dark:text-surface-300">{item.note}</p>}
      <p className="text-xs text-surface-500 dark:text-surface-400">
        Создан {new Date(item.createdAt).toLocaleDateString('ru-RU')}, использован: {item.used} из {item.uses}
      </p>
      <div className="mt-3 flex gap-2">
        {confirming ? (
          <>
            <Button size="sm" variant="danger" disabled={busy} onClick={onRemove}>Удалить</Button>
            <Button size="sm" variant="outline" disabled={busy} onClick={() => setConfirming(false)}>Отмена</Button>
          </>
        ) : (
          <>
            {!isOver && <Button size="sm" onClick={copy}>Скопировать</Button>}
            <Button size="sm" variant="outline" disabled={busy} onClick={() => setConfirming(true)}>Удалить</Button>
          </>
        )}
      </div>
    </Card>
  );
};

/** Подарочные коды. Данные сервер отдаёт только владельцу игры */
export const ManageCodes = () => {
  const [data, setData] = useState<GiftCodes | null>(null);
  const [failed, setFailed] = useState(false);
  const [form, setForm] = useState(NEW_CODE);
  const [busy, setBusy] = useState(false);
  const { success, error } = useNotification();

  const load = useCallback(() => {
    loadCodes().then(
      (result) => {
        setData(result);
        setFailed(false);
      },
      () => setFailed(true)
    );
  }, []);
  useEffect(load, [load]);

  const run = async (action: () => Promise<GiftCodes>, message: string) => {
    setBusy(true);
    try {
      setData(await action());
      success(message);
      return true;
    } catch {
      error('Сервер не принял изменения. Проверьте связь и попробуйте ещё раз');
      return false;
    } finally {
      setBusy(false);
    }
  };
  const describeGift = ({ itemId, tokens }: Pick<GiftCode, 'itemId' | 'tokens'>) => {
    const item = data?.items.find((i) => i.id === itemId);
    return item ? describe(item) : `Жетоны: ${tokens}`;
  };
  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (await run(() => createCode({ ...form, tokens: form.itemId ? 0 : form.tokens }), 'Код создан')) setForm(NEW_CODE);
  };

  return (
    <div className="min-h-screen bg-gradient-green pb-28">
      <div className="mx-auto max-w-md space-y-4 px-4 py-6">
        <h1 className="page-title">Подарочные коды</h1>
        {data ? (
          <>
            <Card>
              <form onSubmit={handleSubmit} className="space-y-3 text-sm font-medium text-surface-700 dark:text-surface-200">
                <label className="block">
                  Что подарить
                  <select className="field" value={form.itemId ?? ''} onChange={(e) => setForm({ ...form, itemId: e.target.value || null })}>
                    <option value="">Жетоны</option>
                    {data.items.map((i) => <option key={i.id} value={i.id}>{describe(i)}{i.kind === 'seeds' && ' (семена)'}</option>)}
                  </select>
                </label>
                {!form.itemId && (
                  <NumberStepper label="Сколько жетонов" value={form.tokens} min={1} max={50} step={1} onChange={(tokens) => setForm({ ...form, tokens: Math.round(tokens) })} />
                )}
                <NumberStepper label="Сколько игроков смогут ввести" value={form.uses} min={1} max={100} step={1} onChange={(uses) => setForm({ ...form, uses: Math.round(uses) })} />
                <label className="block">
                  Заметка для себя
                  <input className="field" maxLength={100} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
                  <span className="mt-1 block text-xs font-normal text-surface-500 dark:text-surface-400">Кому и за что. Игроки её не видят</span>
                </label>
                <Button type="submit" className="w-full" disabled={busy}>Создать код</Button>
              </form>
            </Card>
            {data.codes.map((code) => (
              <CodeRow key={code.id} item={code} gift={describeGift(code)} busy={busy} onRemove={() => void run(() => removeCode(code.id), 'Код удалён')} />
            ))}
          </>
        ) : (
          <Card className="text-center">
            <p className="text-sm text-surface-600 dark:text-surface-300">{failed ? 'Страница недоступна.' : 'Загружаем коды…'}</p>
            {failed && <Button size="sm" className="mt-2" onClick={load}>Повторить</Button>}
          </Card>
        )}
      </div>
      <TabBar />
    </div>
  );
};
