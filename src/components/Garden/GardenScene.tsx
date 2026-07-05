// src/components/Garden/GardenScene.tsx

import { useGameStore } from '../../store/gameStore';
import { usePlantStore } from '../../store/plantStore';
import PlantDisplay from '../Plant/PlantDisplay';
import { ImageWithFallback } from '../UI/ImageWithFallback';
import { equipmentImages } from '../../data/imagePaths';
import { SEED_STRAINS } from '../../data/seedData';

interface GardenSceneProps {
  activeIndex: number;
  onPlantClick: () => void;
}

const GardenScene = ({ activeIndex, onPlantClick }: GardenSceneProps) => {
  const { selectedEquipment, inventory } = useGameStore();
  const { plants } = usePlantStore();

  const currentPlant = plants.length > 0 ? plants[activeIndex] : null;
  const totalPlants = plants.length;

  const boxImage = (() => {
    const id = selectedEquipment.boxId;
    if (!id) return null;
    const item = inventory.find((inv) => inv.id === id && inv.type === 'equipment');
    if (!item) return null;
    return equipmentImages[id] || null;
  })();

  const strainName = currentPlant?.strainId
    ? SEED_STRAINS.find(s => s.id === currentPlant.strainId)?.name
    : null;

  return (
    <div className="relative w-full h-64 mx-auto">
      <div className="absolute inset-0 z-0">
        {boxImage ? (
          <ImageWithFallback
            src={boxImage}
            fallback={<div className="w-full h-full border-4 border-green-700 rounded-lg bg-green-50/30" />}
            className="w-full h-full object-contain"
            alt="Бокс"
          />
        ) : (
          <div className="w-full h-full border-4 border-dashed border-gray-300 rounded-lg bg-gray-50/30 flex items-center justify-center text-gray-400">
            <span className="text-sm">Экипируйте бокс</span>
          </div>
        )}
      </div>

      {currentPlant ? (
        <div
          className="absolute inset-0 z-10 flex flex-col items-center justify-center cursor-pointer"
          onClick={(e) => {
            e.stopPropagation();
            onPlantClick();
          }}
        >
          <div className="w-48 h-48">
            <PlantDisplay
              stage={currentPlant.stage}
              progress={currentPlant.progress}
              variety={currentPlant.variety}
              diseases={currentPlant.diseases}
              health={currentPlant.health}
              className="w-full h-full"
            />
          </div>
          <p className="text-sm font-medium text-gray-700 mt-1">
            {strainName || 'Растение'}
          </p>
          <p className="text-xs text-gray-500">
            {Math.round(currentPlant.progress)}% • ❤️ {Math.round(currentPlant.health)}%
          </p>
        </div>
      ) : (
        <div className="absolute inset-0 z-10 flex items-center justify-center text-gray-400">
          <span>🌱 Нет растений</span>
        </div>
      )}

      {totalPlants > 0 && (
        <div className="absolute bottom-2 left-1/2 transform -translate-x-1/2 z-20 bg-black/50 text-white text-xs px-2 py-1 rounded-full pointer-events-none">
          {activeIndex + 1} / {totalPlants}
        </div>
      )}
    </div>
  );
};

export default GardenScene;