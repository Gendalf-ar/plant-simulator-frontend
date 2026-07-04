// src/components/Modals/SeedSelectionModal.tsx

import { useState } from 'react';
import { useGameStore } from '../../store/gameStore';
import { usePlantStore } from '../../store/plantStore';
import { SEED_STRAINS } from '../../data/seedData';
import { Button, Icon } from '../UI'; // убрали Card

interface SeedSelectionModalProps {
  onSelect: (strainId: string) => void;
  onClose: () => void;
}

export const SeedSelectionModal = ({ onSelect, onClose }: SeedSelectionModalProps) => {
  const { inventory } = useGameStore();
  const { selectedStrainId } = usePlantStore();
  const [selectedId, setSelectedId] = useState<string | null>(selectedStrainId);

  const availableStrains = SEED_STRAINS.filter((strain) => {
    const item = inventory.find((i) => i.id === strain.id && i.type === 'seed');
    return item && item.quantity > 0;
  });

  const handleSelect = () => {
    if (selectedId) {
      onSelect(selectedId);
    } else {
      alert('Выберите сорт');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white rounded-2xl max-w-md w-full max-h-[80vh] flex flex-col p-6 shadow-2xl">
        <div className="flex justify-between items-start mb-4">
          <h2 className="text-xl font-bold text-gray-800">
            <Icon name="plant.seed" size="lg" className="mr-2" />
            Выберите сорт для посадки
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl">
            ✕
          </button>
        </div>

        <div className="flex-1 overflow-y-auto space-y-2">
          {availableStrains.length === 0 ? (
            <p className="text-sm text-gray-500 text-center py-8">
              Нет семян в инвентаре. Купите в магазине.
            </p>
          ) : (
            availableStrains.map((strain) => {
              const isSelected = selectedId === strain.id;
              const count = inventory.find(i => i.id === strain.id && i.type === 'seed')?.quantity || 0;
              return (
                <div
                  key={strain.id}
                  onClick={() => setSelectedId(strain.id)}
                  className={`p-3 rounded-lg border-2 cursor-pointer transition ${
                    isSelected ? 'border-green-500 bg-green-50' : 'border-gray-200 hover:border-gray-400'
                  }`}
                >
                  <div className="flex justify-between items-center">
                    <div>
                      <p className="font-medium">{strain.name}</p>
                      <p className="text-xs text-gray-500">{count} шт. в инвентаре</p>
                    </div>
                    <Icon
                      name={isSelected ? 'common.success' : 'plant.seed'}
                      size="md"
                      className={isSelected ? 'text-green-500' : 'text-gray-300'}
                    />
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="flex gap-2 mt-4">
          <Button variant="primary" className="flex-1" onClick={handleSelect} disabled={!selectedId}>
            Посадить
          </Button>
          <Button variant="secondary" className="flex-1" onClick={onClose}>
            Отмена
          </Button>
        </div>
      </div>
    </div>
  );
};