// src/components/UI/EquipmentIcon.tsx

import { ImageWithFallback } from './ImageWithFallback';
import { getEquipmentImage } from '../../data/imagePaths';
import { Icon } from './Icon';

interface EquipmentIconProps {
  id: string;
  label: string;
  image?: string | null;
  active?: boolean;
  pulseSpeed?: number;
}

export const EquipmentIcon = ({ id, label, image, active = false, pulseSpeed = 0 }: EquipmentIconProps) => {
  const showPulse = active && pulseSpeed > 0;

  return (
    <div className="flex items-center gap-2 relative">
      <ImageWithFallback
        src={image || getEquipmentImage(id) || ''}
        fallback={<Icon name="equipment.pot" size="sm" />}
        className="w-6 h-6 object-contain"
        alt={label}
      />
      <span className="text-xs text-gray-700">{label}</span>
      {active && (
        <span
          className={`absolute -top-1 -right-1 w-2 h-2 rounded-full bg-green-500 ${
            showPulse ? 'animate-pulse' : 'animate-blink'
          }`}
          style={{
            animationDuration: showPulse ? `${0.2 + (1 - pulseSpeed) * 1.8}s` : '0.8s',
          }}
        />
      )}
    </div>
  );
};