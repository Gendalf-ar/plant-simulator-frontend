import type { PlantState } from '../types/plant';
import { getFloodState, isDead } from './flooding';
import { findSystem } from './hydro';
import { SALT_LIMIT } from './nutrition';
import { getRootFill, isAutoflower, isCrowded } from './pots';

/** Состояние корней, от самого опасного */
export type RootState = 'dead' | 'rot' | 'wet' | 'burn' | 'dry' | 'crowded' | 'fine' | 'seed';

const DRY_WATER = 20;
/** С какого прогресса из семени виден корешок */
export const ROOT_FROM = 35;

export const getRootState = (plant: PlantState): RootState => {
  if (isDead(plant)) return 'dead';
  if (plant.stage === 'seed') return 'seed';
  const flood = getFloodState(plant);
  if (flood !== 'none') return flood;
  if ((plant.salts ?? 0) > SALT_LIMIT) return 'burn';
  if (plant.waterLevel < DRY_WATER) return 'dry';
  return isCrowded(plant) ? 'crowded' : 'fine';
};

/** Что видно в горшке и что с этим делать */
export const describeRoots = (plant: PlantState): { title: string; text: string } => {
  const state = getRootState(plant);
  const isHydro = !!findSystem(plant.potId);
  switch (state) {
    case 'dead': return { title: 'Корни погибли', text: 'Спасать уже нечего. Уберите растение и посадите новое.' };
    case 'rot': return { title: 'Корни гниют', text: 'Они побурели и стали скользкими: в залитой земле нечем дышать. Не поливайте, пока земля не просохнет.' };
    case 'wet': return { title: 'Корням не хватает воздуха', text: 'Земля залита, и корни начинают буреть. Дайте ей просохнуть.' };
    case 'burn': return { title: 'Соли жгут корни', text: `Кончики корней потемнели, ${isHydro ? 'раствор слишком крепкий. Промойте корни' : 'а на земле белый налёт. Промойте землю'} чистой водой в разделе «Питание».` };
    case 'dry': return { title: isHydro ? 'Корни подсыхают' : 'Земля пересохла', text: isHydro ? 'Проверьте, есть ли раствор в баке.' : 'Земля отошла от стенок. Корни ещё живы, полейте растение.' };
    case 'crowded': return { title: 'Корням тесно', text: isAutoflower(plant)
      ? 'Они кружат вдоль стенок. Автоцвет созреет в срок, но куст останется небольшим. Для следующего возьмите горшок просторнее.'
      : 'Они кружат вдоль стенок, рост немного замедлился. В следующий раз возьмите горшок просторнее.' };
    case 'seed': return plant.progress < ROOT_FROM
      ? { title: 'Корней ещё нет', text: 'Семя набухает и просыпается.' }
      : { title: 'Корешок проклюнулся', text: 'Он ищет дорогу вниз, к воде. Следом покажется росток.' };
    default: return { title: 'Корни здоровы', text: `Белые и крепкие.${isHydro ? '' : getRootFill(plant) < 0.45 ? ' Места ещё много.' : ' Земля оплетена хорошо, места хватает.'}` };
  }
};
