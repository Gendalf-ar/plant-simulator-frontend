import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useNotification } from '../../hooks/useNotification';
import { setTrialMode } from '../../services/cloudSave';
import { finishWaiting, growPlants, startNewDay } from '../../services/trialMode';
import type { TrialMode } from '../../services/trialMode';
import { useCloudStore } from '../../store/cloudStore';
import { useGameStore } from '../../store/gameStore';
import { Button } from './Button';
import { Card } from './Card';

const TOOLS = [
  { label: 'Следующая стадия роста', done: 'Растения перешли на следующую стадию', run: () => growPlants(false) },
  { label: 'Вырастить до урожая', done: 'Растения созрели', run: () => growPlants(true) },
  { label: 'Закончить сушку, обновить заказы', done: 'Сушка закончена, заказы обновлены', run: finishWaiting },
  { label: 'Начать новый день', done: 'Подарок, задания и товары дня снова доступны', run: startNewDay },
];

const TEXTS: Record<TrialMode, { title: string; off: string; on: string; started: string }> = {
  dev: {
    title: 'Режим разработчика',
    off: 'Монеты без предела и 25 уровень. Ваш обычный сад сохранится отдельно и вернётся, когда вы выключите режим.',
    on: 'Включён: монеты не кончаются, открыто всё.',
    started: 'Режим разработчика включён',
  },
  beta: {
    title: 'Бета-режим',
    off: 'Пробный сад с 25 уровнем и 10 000 000 монет, чтобы проверить всё, что есть в игре. Ваш обычный сад сохранится отдельно, и вы вернётесь в него, когда захотите.',
    on: 'Вы в пробном саду. Нашли ошибку? Нажмите «Сообщить об ошибке»: игра сама соберёт, что нужно для проверки. Турнир, жетоны и барахолка работают только в обычном саду.',
    started: 'Пробный сад готов. Удачной проверки!',
  },
};

/** Пробный сад с кнопками, которые ускоряют проверку. Включить его сервер даёт только владельцу или бета-тестеру */
const TrialCard = ({ mode, isOn }: { mode: TrialMode; isOn: boolean }) => {
  const [switching, setSwitching] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const { success, error } = useNotification();
  const text = TEXTS[mode];

  const handleSwitch = async () => {
    setSwitching(true);
    const isDone = await setTrialMode(mode, !isOn);
    setSwitching(false);
    setLeaving(false);
    if (!isDone) error('Не получилось: нет связи с сервером или прогресс ещё сохраняется');
    else success(isOn ? 'Обычный сад вернулся' : text.started);
  };

  return (
    <Card>
      <h2 className="font-medium text-surface-800 dark:text-surface-100">{text.title}</h2>
      <p className="mt-1 text-sm text-surface-600 dark:text-surface-300">{isOn ? text.on : text.off}</p>
      {isOn && (
        <div className="mt-3 grid gap-2">
          {TOOLS.map(({ label, done, run }) => (
            <Button key={label} size="sm" variant="outline" onClick={() => { run(); success(done); }}>{label}</Button>
          ))}
          {mode === 'beta' && <Link to="/report" className="btn rounded-xl px-3 py-2 text-sm">Сообщить об ошибке</Link>}
        </div>
      )}
      {leaving ? (
        <div className="mt-3">
          <p className="text-sm text-surface-700 dark:text-surface-200">Пробный сад исчезнет, а обычный вернётся таким, каким был.</p>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <Button size="sm" variant="danger" disabled={switching} onClick={handleSwitch}>{switching ? 'Подождите…' : 'Вернуться'}</Button>
            <Button size="sm" variant="outline" disabled={switching} onClick={() => setLeaving(false)}>Отмена</Button>
          </div>
        </div>
      ) : (
        <Button className="mt-3 w-full" variant={isOn ? 'outline' : 'primary'} disabled={switching} onClick={isOn ? () => setLeaving(true) : handleSwitch}>
          {switching ? 'Подождите…' : isOn ? 'Вернуться в обычный сад' : mode === 'beta' ? 'Начать проверку' : 'Включить'}
        </Button>
      )}
    </Card>
  );
};

/** Карточку видит только владелец игры */
export const DevCard = () => {
  const { devMode, betaMode } = useGameStore();
  return betaMode ? null : <TrialCard mode="dev" isOn={devMode} />;
};

/** Карточка для тех, кто ввёл код бета-тестера */
export const BetaCard = () => {
  const { devMode, betaMode } = useGameStore();
  const isTester = useCloudStore((s) => s.isTester);
  return betaMode || (isTester && !devMode) ? <TrialCard mode="beta" isOn={betaMode} /> : null;
};
