import type { PlantState, PlantTraining, PlantVariety } from '../types/plant';
import { isDead } from './flooding';

/** С этого уровня игра предлагает формировать куст */
export const TRAINING_LEVEL = 3;

const MAX_TOPS = 2;
/** Прищипка вовремя, для автоцвета и во время цветения: на сколько процентов меняется урожай */
const TOP_CHANGE = { good: 8, auto: -5, late: -15 };
const TIE_GAIN = 6;
/** Пасынок, убранный маленьким, и переросший */
const SHOOT_GAIN = { fresh: 3, old: 1 };
/** После прищипки куст растёт вдвое медленнее, пока не проживёт такую долю своей жизни */
const HEALING_SHARE = 0.04;
/** Когда у томата появляются пасынки */
const SHOOTS = [['vegetative', 40], ['flowering', 10], ['flowering', 70]] as const;
const ORDER = ['seed', 'sprout', 'vegetative', 'flowering', 'fruiting'];

/** Что ещё прибавляет урожай, в процентах: шпалера огурцу, снятый первый цветок перцу, обрезка усов клубнике, прищипка базилику */
const CARE_GAIN: Partial<Record<PlantVariety, number>> = { cucumber: 6, pepper: 5, strawberry: 4, basil: 5 };
/** Прибавка от ухода, который нужен этой культуре. 0 – ухаживать не за чем */
export const getCareGain = (variety: PlantVariety): number => CARE_GAIN[variety] ?? 0;

const isGrowing = (plant: PlantState) => !isDead(plant) && !(plant.stage === 'fruiting' && plant.progress >= 100);
/** Прищипка прошла, но куст ещё не оправился: сколько игровых дней роста осталось */
export const getHealingDays = (plant: PlantState): number => Math.max(0, (plant.training?.healsAt ?? 0) - (plant.growthDays ?? 0));

/** Возраст растения через days дней обычного роста. Пока куст заживает, он растёт вдвое медленнее */
export const growOlder = (plant: PlantState, age: number, days: number): number => {
  const healing = Math.max(0, (plant.training?.healsAt ?? 0) - age);
  return days <= healing * 2 ? age + days / 2 : age + healing + (days - healing * 2);
};

/** Во сколько раз формировка изменила урожай */
export const getTrainingFactor = (plant: PlantState): number => 1 + (plant.training?.crop ?? 0) / 100;

const change = (plant: PlantState, added: Partial<PlantTraining>, crop: number): PlantState => ({
  ...plant, training: { ...plant.training, ...added, crop: (plant.training?.crop ?? 0) + crop },
});

/** Что даст прищипка верхушки. null – прищипывать нечего */
export const getTopOffer = (plant: PlantState): { crop: number; advice: string } | null => {
  const tops = plant.training?.tops ?? 0;
  if (plant.variety !== 'weed' || !isGrowing(plant) || getHealingDays(plant) > 0) return null;
  if (plant.stage === 'flowering' && tops === 0) {
    return { crop: TOP_CHANGE.late, advice: 'Куст уже цветёт. Если срезать верхушку сейчас, пропадёт самый крупный цветок.' };
  }
  if (plant.stage !== 'vegetative') return null;
  if (!plant.isPhotoperiod) {
    return tops > 0 ? null : { crop: TOP_CHANGE.auto, advice: 'Автоцвет зацветёт раньше, чем оправится. Ему лучше подвязать ветки.' };
  }
  return tops >= MAX_TOPS ? null : { crop: TOP_CHANGE.good, advice: 'Вместо одной верхушки вырастут две. Пока куст заживает, он растёт вдвое медленнее.' };
};

export const cutTop = (plant: PlantState): PlantState => {
  const offer = getTopOffer(plant);
  if (!offer) return plant;
  const healsAt = (plant.growthDays ?? 0) + plant.totalDays * HEALING_SHARE;
  return change(plant, { tops: (plant.training?.tops ?? 0) + 1, healsAt }, offer.crop);
};

/** Ветки канны и плети огурца гнутся, пока куст растёт и только начинает цвести */
export const canTie = (plant: PlantState): boolean =>
  (plant.variety === 'weed' || plant.variety === 'cucumber') && isGrowing(plant) && !plant.training?.tied && (plant.stage === 'vegetative' || (plant.stage === 'flowering' && plant.progress < 50));

export const tieBranches = (plant: PlantState): PlantState => (canTie(plant) ? change(plant, { tied: true }, TIE_GAIN) : plant);

/** Первый цветок перца снимают, пока из него не завязался плод */
export const canPickBud = (plant: PlantState): boolean =>
  plant.variety === 'pepper' && isGrowing(plant) && !plant.training?.bud && plant.stage === 'flowering' && plant.progress < 50;
export const pickBud = (plant: PlantState): PlantState => (canPickBud(plant) ? change(plant, { bud: true }, getCareGain(plant.variety)) : plant);

/** Клубника пускает усы перед каждым урожаем */
export const hasRunners = (plant: PlantState): boolean =>
  plant.variety === 'strawberry' && isGrowing(plant) && !plant.training?.runners && ((plant.stage === 'flowering' && plant.progress >= 20) || plant.stage === 'fruiting');
export const cutRunners = (plant: PlantState): PlantState => (hasRunners(plant) ? change(plant, { runners: true }, getCareGain(plant.variety)) : plant);

/** Базилик прищипывают, пока он не вытянулся: до первой срезки */
export const canPinch = (plant: PlantState): boolean =>
  plant.variety === 'basil' && isGrowing(plant) && !plant.training?.tops && !plant.wavesDone && ((plant.stage === 'vegetative' && plant.progress >= 30) || plant.stage === 'flowering');
export const pinch = (plant: PlantState): PlantState => (canPinch(plant) ? change(plant, { tops: 1 }, getCareGain(plant.variety)) : plant);

/** Весь уход, который культуре пора дать прямо сейчас. Если ничего не нужно, растение то же самое */
export const giveCare = (plant: PlantState): PlantState => (getCareGain(plant.variety) ? [tieBranches, pickBud, cutRunners, pinch].reduce((p, care) => care(p), plant) : plant);

/** Обрезка усов помогает только одному сбору, остальное остаётся с кустом */
export const startNextTraining = (training?: PlantTraining): PlantTraining | undefined => (training?.runners ? undefined : training);

/** Пасынки томата: сколько выросло и сколько процентов урожая сохранится, если убрать их сейчас */
export const getShoots = (plant: PlantState): { count: number; crop: number } => {
  if (plant.variety !== 'tomato' || !isGrowing(plant)) return { count: 0, crop: 0 };
  const isPast = ([stage, progress]: readonly [string, number]) => {
    const gone = ORDER.indexOf(plant.stage) - ORDER.indexOf(stage);
    return gone > 0 || (gone === 0 && plant.progress >= progress);
  };
  const grown = SHOOTS.filter(isPast).length;
  const count = grown - (plant.training?.shoots ?? 0);
  if (count <= 0) return { count: 0, crop: 0 };
  // Последний ещё мал, пока не вырос следующий и не завязались плоды
  const fresh = plant.stage === 'fruiting' ? 0 : 1;
  return { count, crop: fresh * SHOOT_GAIN.fresh + (count - fresh) * SHOOT_GAIN.old };
};
/** Все пасынки, которые бывают у томата */
export const ALL_SHOOTS = SHOOTS.length;

export const removeShoots = (plant: PlantState): PlantState => {
  const { count, crop } = getShoots(plant);
  return count ? change(plant, { shoots: (plant.training?.shoots ?? 0) + count }, crop) : plant;
};

/** Все способы формировки */
export const TRAININGS = { top: cutTop, tie: tieBranches, shoots: removeShoots, bud: pickBud, runners: cutRunners, pinch };
export type TrainingKind = keyof typeof TRAININGS;

/** Что на рисунке: прищипанный куст ниже и шире, подвязанный – ещё шире, у клубники видны усы */
export const getTrainingLook = (plant: PlantState) => ({
  tops: plant.training?.tops ?? 0, tied: !!plant.training?.tied, cut: !!plant.wavesDone, runners: hasRunners(plant),
});
