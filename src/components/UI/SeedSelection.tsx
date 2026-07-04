// src/components/UI/SeedSelection.tsx

import { useState } from 'react';
import { useGameStore } from '../../store/gameStore';
import { usePlantStore } from '../../store/plantStore';
import { SEED_STRAINS } from '../../data/seedData';
import { seedImages } from '../../data/imagePaths';
import { ImageWithFallback } from './ImageWithFallback';
import { Button } from './Button';
import { Card } from './Card';
import { Icon } from './Icon';

export const SeedSelection = () => {
  const { buySeed, profile } = useGameStore();
  const { selectedStrainId, setSelectedStrainId } = usePlantStore();
  const [message, setMessage] = useState('');

  const handleBuySeed = (strainId: string) => {
    const success = buySeed(strainId);
    setMessage(success ? '✅ Семена куплены!' : '❌ Недостаточно монет!');
    setTimeout(() => setMessage(''), 2000);
  };

  return (
    <div className="mb-4">
      <h3 className="text-lg font-semibold text-gray-700 mb-2">
        <Icon name="plant.seed" size="sm" /> Выбери сорт
      </h3>
      <div className="flex gap-2 overflow-x-auto pb-2">
        {SEED_STRAINS.map((strain) => {
          const isSelected = selectedStrainId === strain.id;
          return (
            <Card
              key={strain.id}
              className={`w-28 flex-shrink-0 p-2 text-center cursor-pointer transition-all ${
                isSelected ? 'border-2 border-green-500' : ''
              }`}
              onClick={() => setSelectedStrainId(strain.id)}
            >
              <ImageWithFallback
                src={seedImages[strain.id] || seedImages[strain.category]}
                fallback={<Icon name="plant.seed" size="lg" />}
                className="w-12 h-12 object-contain mx-auto"
                alt={strain.name}
              />
              <p className="text-sm font-medium mt-1">{strain.name}</p>
              <p className="text-xs text-gray-500">
                <Icon name="common.coins" size="sm" /> {strain.price}
              </p>
              <Button
                size="sm"
                variant="secondary"
                className="mt-1 w-full text-xs"
                onClick={(e) => {
                  e.stopPropagation();
                  handleBuySeed(strain.id);
                }}
              >
                Купить
              </Button>
            </Card>
          );
        })}
      </div>
      {message && <p className="text-sm text-center mt-2">{message}</p>}
      <p className="text-sm text-gray-600 mt-1">
        <Icon name="common.coins" size="sm" /> Монет: {profile.coins}
      </p>
    </div>
  );
};