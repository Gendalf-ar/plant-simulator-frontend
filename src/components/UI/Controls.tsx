// src/components/UI/Controls.tsx

import { useState } from 'react';
import { usePlantStore } from '../../store/plantStore';
import { useGameStore } from '../../store/gameStore';
import { Button } from './Button';
import { Icon } from './Icon';

export const Controls = () => {
  const { plants, waterPlant, fertilizePlant, harvest, removePlant, cureDisease } = usePlantStore();
  const { inventory } = useGameStore();
  const [message, setMessage] = useState('');

  const plant = plants.length > 0 ? plants[0] : null;

  const isFruiting = plant?.stage === 'fruiting';
  const isGrowing = plant !== null;
  const isDead = plant ? plant.health <= 0 : false;
  const hasDisease = plant && plant.diseases.length > 0;

  const getWaterVolume = () => {
    if (!plant) return 0.5;
    const potId = plant.potId;
    const potItem = potId ? inventory.find(i => i.id === potId) : null;
    const pot = potItem?.equipment as any;
    const baseVolume = 0.5;
    const volumeMultiplier = pot?.volumeMultiplier ?? 1;
    return baseVolume * volumeMultiplier;
  };

  const handleWater = () => {
    if (isGrowing && !isDead && plant) {
      const volume = getWaterVolume();
      waterPlant(plant.plantId, volume);
    }
  };

  const handleFertilize = () => {
    if (isGrowing && !isDead && plant) {
      fertilizePlant(plant.plantId);
    }
  };

  const handleHarvest = () => {
    if (isFruiting && !isDead && plant) {
      harvest(plant.plantId);
    }
  };

  const handleRemove = () => {
    if (!plant) return;
    if (window.confirm(`Удалить растение ${plant.strainId}?`)) {
      removePlant(plant.plantId);
    }
  };

  const handleTreat = () => {
    if (!plant || !hasDisease) return;
    const disease = plant.diseases[0];
    if (!disease) return;
    cureDisease(plant.plantId, disease);
    setMessage(`💊 Лечение от ${disease} применено`);
    setTimeout(() => setMessage(''), 2000);
  };

  if (!isGrowing) return null;

  return (
    <div className="flex flex-col items-center gap-3 mt-4">
      <div className="flex gap-3 w-full">
        <Button variant="secondary" size="md" className="flex-1" onClick={handleWater} disabled={!isGrowing || isDead}>
          <Icon name="action.water" size="sm" /> Полив
        </Button>
        <Button variant="primary" size="md" className="flex-1" onClick={handleFertilize} disabled={!isGrowing || isDead}>
          <Icon name="action.fertilize" size="sm" /> Удобрение
        </Button>
        <Button variant="success" size="md" className="flex-1" onClick={handleHarvest} disabled={!isFruiting || isDead}>
          <Icon name="action.harvest" size="sm" /> Собрать
        </Button>
      </div>
      <div className="flex gap-3">
        <Button variant="outline" size="sm" onClick={handleTreat} disabled={!hasDisease || isDead}>
          <Icon name="action.treat" size="sm" /> Лечить
        </Button>
        <Button variant="danger" size="sm" onClick={handleRemove}>
          <Icon name="action.remove" size="sm" /> Убрать
        </Button>
      </div>
      {message && <p className="text-sm text-center text-gray-700">{message}</p>}
    </div>
  );
};

export default Controls;