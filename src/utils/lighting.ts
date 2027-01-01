import { getNow } from './clock';

interface LightSettings {
  /** null – лампы нет, и таймеру нечем управлять */
  lightId?: string | null;
  lightManualOverride: 'on' | 'off' | null;
  timerId: string | null;
  timerOnHour: number | null;
  timerOffHour: number | null;
}

/** Сколько часов в сутки горит лампа. null – лампы или таймера нет, и растение живёт по солнцу */
export const getLightHours = ({ lightId, lightManualOverride, timerId, timerOnHour, timerOffHour }: LightSettings): number | null => {
  if (lightId === null) return null;
  if (lightManualOverride === 'on') return 24;
  if (lightManualOverride === 'off') return 0;
  return timerId ? ((timerOffHour ?? 20) - (timerOnHour ?? 8) + 24) % 24 || 24 : null;
};

/** Горит ли сейчас свет: ручной режим важнее таймера. Без таймера лампу включают утром и гасят вечером */
export const isLightCurrentlyOn = (selectedEquipment: LightSettings): boolean => {
  if (selectedEquipment.lightId === null) return false;
  const override = selectedEquipment.lightManualOverride;
  if (override === 'on') return true;
  if (override === 'off') return false;
  const timerId = selectedEquipment.timerId;
  if (!timerId) return getDaylight(new Date(getNow()).getHours());
  const onHour = selectedEquipment.timerOnHour ?? 8;
  const offHour = selectedEquipment.timerOffHour ?? 20;
  const now = new Date(getNow());
  const currentHour = now.getHours();
  if (onHour < offHour) {
    return currentHour >= onHour && currentHour < offHour;
  } else {
    return currentHour >= onHour || currentHour < offHour;
  }
};

const pad = (hour: number) => `${String(hour).padStart(2, '0')}:00`;

/** Горит ли лампа и когда это изменится. Таймер живёт по часам игрока, а не по игровым дням */
export const describeLight = (settings: LightSettings, dim = 100): { isOn: boolean; text: string } => {
  const isOn = dim > 0 && isLightCurrentlyOn(settings);
  const { lightManualOverride: manual, timerId, timerOnHour, timerOffHour } = settings;
  if (dim === 0) return { isOn, text: 'Не светит: яркость на нуле' };
  if (manual !== null) return { isOn, text: isOn ? 'Включена вручную' : 'Выключена вручную' };
  const [on, off] = timerId ? [timerOnHour ?? 8, timerOffHour ?? 20] : [8, 8 + NATURAL_HOURS];
  if (on === off) return { isOn, text: 'Горит круглые сутки' };
  return { isOn, text: isOn ? `Горит, погаснет в ${pad(off)}` : `Погашена, включится в ${pad(on)}` };
};

/** Фотопериодные сорта зацветают, когда день не длиннее этого */
export const FLOWERING_HOURS = 12;
/** За окном день и ночь поровну */
const NATURAL_HOURS = 12;

/** Светло ли за окном */
export const getDaylight = (hour: number): boolean => hour >= 8 && hour < 8 + NATURAL_HOURS;

/** Длина дня для растения: по лампе, а без неё или с погашенной – по дневному свету */
export const getDayLength = (settings: LightSettings): number => getLightHours(settings) || NATURAL_HOURS;
