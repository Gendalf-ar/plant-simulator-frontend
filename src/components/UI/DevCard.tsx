import { useState } from 'react';
import { useNotification } from '../../hooks/useNotification';
import { setDevMode } from '../../services/cloudSave';
import { finishWaiting, growPlants, startNewDay } from '../../services/devMode';
import { useGameStore } from '../../store/gameStore';
import { Button } from './Button';
import { Card } from './Card';

const TOOLS = [
  { label: 'Следующая стадия роста', done: 'Растения перешли на следующую стадию', run: () => growPlants(false) },
  { label: 'Вырастить до урожая', done: 'Растения созрели', run: () => growPlants(true) },
  { label: 'Закончить сушку, обновить заказы', done: 'Сушка закончена, заказы обновлены', run: finishWaiting },
  { label: 'Начать новый день', done: 'Подарок, задания и товары дня снова доступны', run: startNewDay },
];

/** Режим разработчика. Карточку видит только владелец игры, и сервер включает режим только ему */
export const DevCard = () => {
  const isOn = useGameStore((s) => s.devMode);
  const [switching, setSwitching] = useState(false);
  const { success, error } = useNotification();

  const handleSwitch = async () => {
    setSwitching(true);
    const isDone = await setDevMode(!isOn);
    setSwitching(false);
    if (!isDone) error('Не получилось: нет связи с сервером или прогресс ещё сохраняется');
    else success(isOn ? 'Обычный сад вернулся' : 'Режим разработчика включён');
  };

  return (
    <Card>
      <h2 className="font-medium text-surface-800 dark:text-surface-100">Режим разработчика</h2>
      <p className="mt-1 text-sm text-surface-600 dark:text-surface-300">
        {isOn
          ? 'Включён: монеты не кончаются, открыто всё. При выключении пробный сад исчезнет, а обычный вернётся таким, каким был.'
          : 'Монеты без предела и 25 уровень. Ваш обычный сад сохранится отдельно и вернётся, когда вы выключите режим.'}
      </p>
      {isOn && (
        <div className="mt-3 grid gap-2">
          {TOOLS.map(({ label, done, run }) => (
            <Button key={label} size="sm" variant="outline" onClick={() => { run(); success(done); }}>{label}</Button>
          ))}
        </div>
      )}
      <Button className="mt-3 w-full" variant={isOn ? 'danger' : 'primary'} disabled={switching} onClick={handleSwitch}>
        {switching ? 'Подождите…' : isOn ? 'Выключить' : 'Включить'}
      </Button>
    </Card>
  );
};
