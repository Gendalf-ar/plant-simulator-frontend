import type { Help } from '../api/friendsApi';
import { useGameStore } from '../store/gameStore';
import { usePlantStore } from '../store/plantStore';
import { visitParked } from './gardens';
import { updatePlants } from '../utils/growthCalculator';
import { isRipe } from '../utils/plantNeeds';

/** На какую часть всего срока подрастает растение от одного полива друга */
export const HELP_GROWTH = 0.03;

/**
 * Учитывает помощь, о которой этот сад ещё не знает: монеты, полив и рост.
 * Отметка об этом лежит в самом сохранении, поэтому помощь не потеряется и не придёт дважды
 */
export const applyHelps = (helps: Help[]): Help[] => {
  const fresh = helps.filter((h) => h.id > useGameStore.getState().helpTaken);
  if (fresh.length === 0) return [];
  const waterings = fresh.filter((h) => h.role === 'host');
  const waterHere = () => {
    const { plants } = usePlantStore.getState();
    if (plants.length === 0) return;
    // Сначала досчитываем время без хозяина, иначе вода от друга сразу бы ушла
    const grown = updatePlants(plants).map((plant) => {
      // Посаженное уже после полива друг не поливал
      const count = waterings.filter((h) => h.id > plant.plantedAt).length;
      if (count === 0 || isRipe(plant)) return plant;
      return {
        ...plant,
        waterLevel: 100,
        substrateMoisture: 100,
        ...(plant.growthDays !== undefined && { growthDays: plant.growthDays + plant.totalDays * HELP_GROWTH * count }),
      };
    });
    usePlantStore.setState({ plants: grown });
  };
  if (waterings.length > 0) {
    waterHere();
    // Друг полил оба сада
    visitParked(waterHere);
  }
  useGameStore.getState().takeHelp(Math.max(...fresh.map((h) => h.id)), fresh.reduce((sum, h) => sum + h.coins, 0));
  return fresh;
};
