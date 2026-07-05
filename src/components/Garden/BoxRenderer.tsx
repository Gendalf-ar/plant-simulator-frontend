import { useGameStore } from '../../store/gameStore';
import { EQUIPMENT_SHOP } from '../../config/equipment';

interface BoxRendererProps {
  children: React.ReactNode;
}

export const BoxRenderer = ({ children }: BoxRendererProps) => {
  const { selectedEquipment } = useGameStore();
  const boxId = selectedEquipment.boxId;
  const box = boxId ? EQUIPMENT_SHOP.boxes.find(b => b.id === boxId) : null;
  const isGreenhouse = box?.type === 'greenhouse';
  const isGrowbox = box?.type === 'growbox';
  const isOpen = box?.type === 'open';

  let boxStyle = 'relative w-full h-64 rounded-lg overflow-hidden border-4 transition-all duration-300';
  let backgroundClass = 'bg-gradient-to-b from-green-100/30 to-green-200/30';

  if (isGreenhouse) {
    boxStyle += ' border-green-400 shadow-lg shadow-green-500/20';
    backgroundClass = 'bg-gradient-to-b from-green-50/40 to-green-200/40';
  } else if (isGrowbox) {
    boxStyle += ' border-gray-600 shadow-lg shadow-gray-700/30';
    backgroundClass = 'bg-gradient-to-b from-gray-800/80 to-gray-900/80';
  } else if (isOpen) {
    boxStyle += ' border-green-700 border-dashed shadow-none';
    backgroundClass = 'bg-gradient-to-b from-green-100/20 to-green-300/20';
  } else {
    return (
      <div className="relative w-full h-64 rounded-lg border-2 border-dashed border-gray-300 bg-gray-50/50 flex items-center justify-center text-gray-400">
        <span className="text-sm">🌱 Экипируйте бокс</span>
      </div>
    );
  }

  return (
    <div className={`${boxStyle} ${backgroundClass}`}>
      {isGrowbox && (
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_#2a2a2a_1px,_transparent_1px)] bg-[length:20px_20px] opacity-30" />
      )}
      {isGreenhouse && (
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_rgba(255,255,255,0.05)_0%,_transparent_70%)]" />
      )}
      <div className="relative z-10 w-full h-full flex flex-col items-center justify-end p-4">
        {children}
      </div>
    </div>
  );
};