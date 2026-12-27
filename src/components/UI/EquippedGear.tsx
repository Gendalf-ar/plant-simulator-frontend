// src/components/UI/EquippedGear.tsx

import { useGameStore } from '../../store/gameStore';
import { getEquipmentImage } from '../../data/imagePaths';
import { ImageWithFallback } from './ImageWithFallback';

export const EquippedGear = () => {
  const { selectedEquipment, inventory } = useGameStore();

  const getItem = (id: string | null) => {
    if (!id) return null;
    return inventory.find((item) => item.id === id && item.type === 'equipment');
  };

  const items = [
    { id: selectedEquipment.potId, label: 'Горшок' },
    { id: selectedEquipment.lightId, label: 'Лампа' },
    { id: selectedEquipment.substrateId, label: 'Субстрат' },
    { id: selectedEquipment.boxId, label: 'Бокс' },
    { id: selectedEquipment.exhaustId, label: 'Вытяжка' },
    { id: selectedEquipment.filterId, label: 'Угольный фильтр' },
    { id: selectedEquipment.fanId, label: 'Вентилятор' },
  ];

  const equipped = items.filter((item) => item.id);

  if (equipped.length === 0) {
    return (
      <div className="text-xs text-gray-400 text-center mt-2">
        Оборудование не экипировано
      </div>
    );
  }

  return (
    <div className="flex flex-wrap justify-center gap-2 mt-2">
      {equipped.map(({ id, label }) => {
        const item = getItem(id);
        if (!item) return null;
        const imageSrc = getEquipmentImage(id!) ?? '';
        return (
          <div key={id} title={label} className="flex items-center bg-white/80 rounded-full px-2 py-1 shadow-sm text-xs">
            <ImageWithFallback
              src={imageSrc}
              fallback={<span className="text-sm">🔧</span>}
              className="w-5 h-5 object-contain mr-1"
              alt={item.name}
            />
            <span className="truncate max-w-[60px]">{item.name}</span>
          </div>
        );
      })}
    </div>
  );
};