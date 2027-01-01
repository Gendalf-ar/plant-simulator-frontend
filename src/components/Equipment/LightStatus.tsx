import { useHour } from '../../hooks/useHour';
import { useGameStore } from '../../store/gameStore';
import { describeLight } from '../../utils/lighting';
import { LightSign } from '../Art/EquipmentFigures';

/** Горит ли лампа сейчас и когда это изменится */
export const LightStatus = () => {
  useHour();
  const gear = useGameStore((s) => s.selectedEquipment);
  const { isOn, text } = describeLight(gear, gear.lightDimLevel ?? 100);
  return (
    <p className="mb-3 flex items-center gap-2 text-sm font-bold text-surface-800 dark:text-surface-100" role="status">
      <svg viewBox="-16 -16 32 32" className="h-9 w-9 shrink-0" aria-hidden="true"><LightSign on={isOn} /></svg>
      {text}
    </p>
  );
};
