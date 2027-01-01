import { useGameStore } from '../store/gameStore';
import { usePlantStore } from '../store/plantStore';
import type { PlantState } from '../types/plant';
import { DAY_DURATION_SECONDS } from '../utils/constants';
import { getNow } from '../utils/clock';
import { isDead } from '../utils/flooding';
import { isRipe } from '../utils/plantNeeds';
import { canHarden, getExposure, getGround, isStormOn, isThreat, SAFE_BELOW } from '../utils/storm';

/** Сколько непогоды растение должно принять на себя, чтобы считаться пострадавшим */
const NOTICEABLE = 0.15;

/** Каким было растение к концу непогоды. Пока игрока не было, оно могло вырасти и созреть */
const recall = (plant: PlantState, ms: number): PlantState => {
  const age = (plant.growthDays ?? 0) - Math.max(0, ms) / (DAY_DURATION_SECONDS * 1000);
  const { seedDurationDays: seed = 0, sproutDurationDays: sprout = 0, floweringDurationDays: flowering = 0, fruitingDurationDays: fruiting = 0 } = plant;
  const blooms = plant.isPhotoperiod ? plant.floweringTriggerDay ?? Infinity : seed + sprout + (plant.vegDurationDays ?? 0);
  if (ms < 60_000 || !seed || plant.wavesDone) return plant;
  if (age < seed) return { ...plant, stage: 'seed', progress: 50 };
  if (age < seed + sprout) return { ...plant, stage: 'sprout', progress: 50 };
  if (age < blooms) return { ...plant, stage: 'vegetative', progress: 50 };
  return { ...plant, stage: age < blooms + flowering ? 'flowering' : 'fruiting', progress: age < blooms + flowering + fruiting ? 50 : 100 };
};

/** Ведёт непогоду: запоминает влажность в начале, а в конце закаляет защищённых и пишет итог */
export const runStorm = () => {
  const game = useGameStore.getState();
  const { storm, selectedEquipment } = game;
  const now = getNow();
  if (!storm) return game.refreshStorm();
  const { plants } = usePlantStore.getState();
  if (isStormOn(storm, now)) {
    if (!storm.water) useGameStore.setState({ storm: { ...storm, water: Object.fromEntries(plants.map((p) => [p.plantId, Math.round(p.waterLevel)])) } });
    return;
  }
  if (now < storm.until) return;

  const ground = getGround(selectedEquipment.boxId);
  const past = new Map(plants.map((p) => [p.plantId, recall(p, now - storm.until)]));
  const caught = isThreat(storm.kind, ground) ? plants.filter((p) => p.plantedAt < storm.at && !isDead(p) && !isRipe(past.get(p.plantId)!)) : [];
  const ids = { safe: 0, hurt: 0, hard: 0 };
  const next = plants.map((plant) => {
    if (!caught.includes(plant)) return plant;
    const { now: taken = 0, ...storms } = plant.storms ?? {};
    const isSafe = getExposure(storm, past.get(plant.plantId)!, selectedEquipment) <= SAFE_BELOW;
    if (taken >= NOTICEABLE) ids.hurt += 1;
    else if (isSafe) ids.safe += 1;
    const hardens = isSafe && taken < NOTICEABLE && canHarden(past.get(plant.plantId)!);
    if (hardens) ids.hard += 1;
    return { ...plant, storms: { ...storms, ...(hardens && { hard: (storms.hard ?? 0) + 1 }) } };
  });
  if (caught.length > 0) usePlantStore.setState({ plants: next });
  useGameStore.setState({
    storm: null,
    stormReport: caught.length > 0 ? { kind: storm.kind, ...ids, isAway: ids.hurt === 0 && ids.safe < caught.length } : null,
  });
};
