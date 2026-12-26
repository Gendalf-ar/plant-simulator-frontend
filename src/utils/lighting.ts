import { getNow } from './clock';
interface LightSettings {
  lightManualOverride: 'on' | 'off' | null;
  timerId: string | null;
  timerOnHour: number | null;
  timerOffHour: number | null;
}

/** Сколько часов в сутки горит лампа. null – таймера нет, и расписание не задано */
export const getLightHours = ({ lightManualOverride, timerId, timerOnHour, timerOffHour }: LightSettings): number | null => {
  if (lightManualOverride === 'on') return 24;
  if (lightManualOverride === 'off') return 0;
  return timerId ? ((timerOffHour ?? 20) - (timerOnHour ?? 8) + 24) % 24 || 24 : null;
};

/** Горит ли сейчас свет: ручной режим важнее таймера */
export const isLightCurrentlyOn = (selectedEquipment: LightSettings): boolean => {
  const override = selectedEquipment.lightManualOverride;
  if (override === 'on') return true;
  if (override === 'off') return false;
  const timerId = selectedEquipment.timerId;
  if (!timerId) return false;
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
