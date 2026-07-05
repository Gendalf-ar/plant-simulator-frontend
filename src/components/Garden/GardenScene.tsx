// src/components/Garden/GardenScene.tsx

import { usePlantStore } from '../../store/plantStore';
import { useGameStore } from '../../store/gameStore';
import { BoxRenderer, Pot, Substrate, EquipmentOverlay } from './index';
import PlantDisplay from '../Plant/PlantDisplay';
import { SEED_STRAINS } from '../../data/seedData';

interface GardenSceneProps {
  onPlantClick: (index: number) => void;
}

export const GardenScene = ({ onPlantClick }: GardenSceneProps) => {
  const { plants } = usePlantStore();
  const { selectedEquipment } = useGameStore();

  const hasPlants = plants.length > 0;

  const getPotSize = () => {
    const potId = selectedEquipment.potId;
    if (!potId) return 'medium';
    if (potId.includes('small')) return 'small';
    if (potId.includes('large')) return 'large';
    return 'medium';
  };

  const getSubstrateType = () => {
    const subId = selectedEquipment.substrateId;
    if (!subId) return 'soil';
    if (subId.includes('coconut')) return 'coconut';
    if (subId.includes('hydro')) return 'hydro';
    return 'soil';
  };

  const potSize = getPotSize();
  const substrateType = getSubstrateType();

  return (
    <BoxRenderer>
      <div className="flex flex-wrap justify-center items-end h-full w-full gap-3 p-2">
        {hasPlants ? (
          plants.map((plant, index) => {
            const strain = SEED_STRAINS.find(s => s.id === plant.strainId);
            return (
              <div
                key={plant.plantId}
                className="cursor-pointer hover:scale-105 transition-transform duration-200"
                onClick={() => onPlantClick(index)}
                title={`Нажмите, чтобы рассмотреть ${strain?.name || 'растение'}`}
              >
                <Pot size={potSize}>
                  <Substrate type={substrateType} />
                  <div className="absolute inset-0 flex items-center justify-center z-10">
                    <PlantDisplay
                      stage={plant.stage}
                      progress={plant.progress}
                      variety={plant.variety}
                      className="w-full h-full"
                    />
                  </div>
                </Pot>
              </div>
            );
          })
        ) : (
          <div className="text-surface-400 text-sm text-center w-full py-8">
            🌱 Посадите первое растение
          </div>
        )}
      </div>
      <EquipmentOverlay />
    </BoxRenderer>
  );
};

export default GardenScene;