import { useState, useEffect, useCallback } from 'react';
import { useTelegram } from './useTelegram';
import plantService, { type PlantResponse } from '../services/plantService';
import type { PlantState } from '../types/plant';
import type { PlantStage, PlantVariety } from '../types/plant';

// Сервер возвращает только часть полей PlantState
type ServerPlant = Pick<
  PlantState,
  'stage' | 'progress' | 'plantedAt' | 'totalGrowthTime' | 'health' | 'waterLevel' | 'lightLevel' | 'nutrition' | 'variety'
>;

const toServerPlant = (data: PlantResponse): ServerPlant => ({
  stage: data.stage as PlantStage,
  progress: data.progress,
  plantedAt: new Date(data.plantedAt).getTime(),
  totalGrowthTime: data.totalGrowthTime,
  health: data.health,
  waterLevel: data.waterLevel,
  lightLevel: data.lightLevel,
  nutrition: data.nutrition,
  variety: data.variety as PlantVariety,
});

export const useServerPlant = () => {
  const { user } = useTelegram();
  const [plant, setPlant] = useState<ServerPlant | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchPlant = useCallback(async () => {
    if (!user?.id) return;
    try {
      setLoading(true);
      const data = await plantService.getPlant(String(user.id));
      if (data) {
        setPlant(toServerPlant(data));
      } else {
        setPlant(null);
      }
    } catch (err) {
      setError('Не удалось загрузить растение');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [user]);

  // Посадка
  const plantSeed = useCallback(async (variety: string) => {
    if (!user?.id) return;
    try {
      const data = await plantService.plantSeed(String(user.id), variety);
      setPlant(toServerPlant(data));
    } catch (err) {
      console.error(err);
      throw err;
    }
  }, [user]);

  // Действия
  const water = useCallback(async () => {
    if (!user?.id) return;
    await plantService.performAction(String(user.id), 'water');
    await fetchPlant(); // обновляем состояние
  }, [user, fetchPlant]);

  const fertilize = useCallback(async () => {
    if (!user?.id) return;
    await plantService.performAction(String(user.id), 'fertilize');
    await fetchPlant();
  }, [user, fetchPlant]);

  const harvest = useCallback(async () => {
    if (!user?.id) return;
    await plantService.harvest(String(user.id));
    await fetchPlant();
  }, [user, fetchPlant]);

  // Периодическое обновление (каждые 30 секунд)
  useEffect(() => {
    if (!user?.id) return;
    fetchPlant();
    const interval = setInterval(fetchPlant, 30000);
    return () => clearInterval(interval);
  }, [user, fetchPlant]);

  return {
    plant,
    loading,
    error,
    plantSeed,
    water,
    fertilize,
    harvest,
    refresh: fetchPlant,
  };
};