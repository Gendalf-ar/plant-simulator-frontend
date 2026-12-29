import { useGameStore } from '../store/gameStore';
import type { LabFactor } from './lab';

const MORNING = 8;

/** Переносит удачное условие в сад, если там есть нужный прибор. Возвращает, что сделано или что сделать самому */
export const applyToGarden = (factor: LabFactor, value: number): string => {
  const game = useGameStore.getState();
  const { timerId, lightId, climateControllerId } = game.selectedEquipment;
  switch (factor) {
    case 'hours':
    case 'bloomHours':
      if (!timerId || !lightId) return `Чтобы держать ${value} ч света, поставьте в саду лампу и таймер.`;
      if (value >= 24) return 'Таймер на круглые сутки не ставят: включите лампу вручную в настройках.';
      game.setTimerHours(MORNING, (MORNING + value) % 24);
      return `Таймер в саду поставлен на ${value} ч света.`;
    case 'temperature':
      if (!climateControllerId) return `Держите в саду около ${value}°. Сам её удержит климат-контроль, а без него помогут лампа, вытяжка и кондиционер.`;
      game.setTargetTemperature(value);
      return `Климат-контроль в саду теперь держит ${value}°.`;
    case 'humidity':
      if (!climateControllerId) return `Держите в саду влажность около ${value}%. Поднимает её увлажнитель, опускает вытяжка.`;
      game.setTargetHumidity(value);
      return `Климат-контроль в саду теперь держит влажность ${value}%.`;
    case 'watering':
      return value === 0 ? 'Поливайте, когда над растением появится капля.' : `Поливайте раз в ${value} дн., но смотрите на землю: сырую не заливайте.`;
    case 'feed':
      return value === 100 ? 'Разводите удобрение в баке по норме: её показывает раздел «Питание».' : `Держите раствор около ${value}% нормы. Норму показывает раздел «Питание».`;
    case 'pot':
      return 'В саду пересаживать не нужно. Просто выберите горшок попросторнее: растение отблагодарит ростом.';
    case 'treat':
      return 'Увидели на растении вредителей – сразу откройте его карточку и выберите средство.';
    case 'pick':
      return 'Когда урожай созреет, над растением появится корзина. Сутки он ждёт без потерь, потом понемногу теряет качество.';
    case 'care':
      return value ? 'Откройте растение в саду: кнопка в разделе «Формировка куста» появится, когда придёт время. Раздел открывается с 3 уровня.' : 'Этот уход необязательный: без него урожай чуть меньше, но растению не хуже.';
    case 'ph':
      return `Доведите воду в баке до pH ${value.toLocaleString('ru-RU')}. Помогут флаконы PH+ и PH−.`;
  }
};
