interface LightSettings {
  lightManualOverride: 'on' | 'off' | null;
  timerId: string | null;
  timerOnHour: number | null;
  timerOffHour: number | null;
}

/** Горит ли сейчас свет: ручной режим важнее таймера */
export const isLightCurrentlyOn = (selectedEquipment: LightSettings): boolean => {
  const override = selectedEquipment.lightManualOverride;
  if (override === 'on') return true;
  if (override === 'off') return false;
  const timerId = selectedEquipment.timerId;
  if (!timerId) return false;
  const onHour = selectedEquipment.timerOnHour ?? 8;
  const offHour = selectedEquipment.timerOffHour ?? 20;
  const now = new Date();
  const currentHour = now.getHours();
  if (onHour < offHour) {
    return currentHour >= onHour && currentHour < offHour;
  } else {
    return currentHour >= onHour || currentHour < offHour;
  }
};
