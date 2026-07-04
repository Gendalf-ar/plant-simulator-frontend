// src/components/Garden/GardenScene.tsx

import { useGameStore } from '../../store/gameStore';
import { usePlantStore } from '../../store/plantStore';
import PlantDisplay from '../Plant/PlantDisplay';
import { ImageWithFallback } from '../UI/ImageWithFallback';
import { equipmentImages } from '../../data/imagePaths';

export const GardenScene = () => {
  const { selectedEquipment, inventory } = useGameStore();
  const { plants } = usePlantStore();

  // Берём первое растение (или null, если нет растений)
  const currentPlant = plants.length > 0 ? plants[0] : null;

  // Получаем изображение бокса (если экипирован)
  const boxImage = (() => {
    const id = selectedEquipment.boxId;
    if (!id) return null;
    const item = inventory.find((inv) => inv.id === id && inv.type === 'equipment');
    if (!item) return null;
    return equipmentImages[id] || null;
  })();

  const hasPlant = !!currentPlant;

  return (
    <div className="relative w-64 h-64 mx-auto">
      {/* Бокс (фон) */}
      {boxImage && (
        <div className="absolute inset-0 z-0">
          <ImageWithFallback
            src={boxImage}
            fallback={<div className="w-full h-full border-4 border-green-700 rounded-lg bg-green-50/30" />}
            className="w-full h-full object-contain"
            alt="Бокс"
          />
        </div>
      )}

      {/* Растение (первое из массива) */}
      {hasPlant && currentPlant && (
        <div className="absolute inset-0 z-10 flex items-center justify-center">
          <PlantDisplay
            stage={currentPlant.stage}
            progress={currentPlant.progress}
            variety={currentPlant.variety}
            className="w-full h-full"
          />
        </div>
      )}

      {/* Если растений несколько, можно показать индикатор */}
      {plants.length > 1 && (
        <div className="absolute bottom-2 right-2 z-20 bg-black/60 text-white text-xs px-2 py-1 rounded-full">
          +{plants.length - 1}
        </div>
      )}
    </div>
  );
};

export default GardenScene;