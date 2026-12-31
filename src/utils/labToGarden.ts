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
      if (!climateControllerId) return `Держите в саду около ${value}°. Помогут обогреватель, вытяжка и кондиционер, а климат-контроль научится управлять ими сам.`;
      game.setTargetTemperature(value);
      return `Климат-контроль в саду настроен на ${value}°. Держать их он будет вытяжкой, кондиционером и обогревателем, если они стоят.`;
    case 'humidity':
      if (!climateControllerId) return `Держите в саду влажность около ${value}%. Поднимает её увлажнитель, опускает вытяжка.`;
      game.setTargetHumidity(value);
      return `Климат-контроль в саду настроен на влажность ${value}%. Держать её он будет вытяжкой и увлажнителем, если они стоят.`;
    case 'watering':
      return value === 0 ? 'Поливайте, когда над растением появится капля.' : `Поливайте раз в ${value} дн., но смотрите на землю: сырую не заливайте.`;
    case 'feed':
      return value === 100 ? 'Разводите удобрение в баке по норме: её показывает раздел «Питание».' : `Держите раствор около ${value}% нормы. Норму показывает раздел «Питание».`;
    case 'pot':
      return 'В саду пересаживать не нужно. Просто выберите горшок попросторнее: куст вырастет крупнее, а урожай будет тяжелее.';
    case 'treat':
      return 'Увидели на растении вредителей – сразу откройте его карточку и выберите средство.';
    case 'pick':
      return 'Когда урожай созреет, над растением появится корзина. В саду он вас дождётся, а лучший момент покажет лупа в карточке растения.';
    case 'ph':
      return `Доведите воду в баке до pH ${value.toLocaleString('ru-RU')}. Помогут флаконы PH+ и PH−.`;
  }
};
