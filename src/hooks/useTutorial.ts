import { TUTORIAL_STEPS } from '../data/tutorial';
import type { TutorialStep } from '../data/tutorial';
import { useGameStore } from '../store/gameStore';
import { usePlantStore } from '../store/plantStore';

/** Текущий шаг обучения или null, если оно пройдено */
export const useTutorialStep = (): TutorialStep | null => {
  const done = useGameStore((s) => s.tutorialDone);
  const hasPlants = usePlantStore((s) => s.plants.length > 0);
  const step = TUTORIAL_STEPS.find((id) => !done.includes(id)) ?? null;
  if (step === 'plant' && hasPlants) return TUTORIAL_STEPS.find((id) => id !== 'plant' && !done.includes(id)) ?? null;
  // Растение погибло или удалено: без него дальше не пройти
  if (step && step !== 'shop' && !hasPlants) return 'plant';
  return step;
};
