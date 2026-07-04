// src/components/UI/Controls.tsx

import { useState } from 'react';
import { usePlantStore } from '../../store/plantStore';
import { useGameStore } from '../../store/gameStore';
import { Button } from './Button';
import { Icon } from './Icon';

export const Controls = () => {
  const { plants, waterPlant, fertilizePlant, harvest, removePlant, updatePlant } = usePlantStore();
  const { useTreatment } = useGameStore();
  const [message, setMessage] = useState('');

  // Берём первое растение (или null)
  const plant = plants.length > 0 ? plants[0] : null;

  const isFruiting = plant?.stage === 'fruiting';
  const isGrowing = plant !== null;
  const isDead = plant ? plant.health <= 0 : false;
  const hasDisease = plant && plant.diseases.length > 0;

  const handleWater = () => {
    if (isGrowing && !isDead && plant) waterPlant(plant.plantId);
  };

  const handleFertilize = () => {
    if (isGrowing && !isDead && plant) fertilizePlant(plant.plantId);
  };

  const handleHarvest = () => {
    if (isFruiting && !isDead && plant) harvest(plant.plantId);
  };

  const handleRemove = () => {
    if (!plant) return;
    if (window.confirm(`Вы уверены, что хотите убрать растение ${plant.strainId}?`)) {
      removePlant(plant.plantId);
    }
  };

  const handleTreat = () => {
    if (!plant || !hasDisease) return;

    let treatmentId: string | null = null;
    let diseaseToRemove: string | null = null;

    if (plant.diseases.includes('phytophthora')) {
      treatmentId = 'treatment-fungicide';
      diseaseToRemove = 'phytophthora';
    } else if (plant.diseases.includes('aphids')) {
      treatmentId = 'treatment-insecticide';
      diseaseToRemove = 'aphids';
    }

    if (!treatmentId || !diseaseToRemove) {
      setMessage('❌ Неизвестная болезнь');
      setTimeout(() => setMessage(''), 2000);
      return;
    }

    const success = useTreatment(treatmentId);
    if (success) {
      const newDiseases = plant.diseases.filter(d => d !== diseaseToRemove);
      updatePlant(plant.plantId, { ...plant, diseases: newDiseases });
      setMessage('✅ Лечение применено!');
    } else {
      setMessage('❌ Нет препарата! Купите в магазине.');
    }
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