import { Link } from 'react-router-dom';
import { findAilment, findHelper } from '../../data/ailments';
import { getEquipmentImage } from '../../data/imagePaths';
import { useNotification } from '../../hooks/useNotification';
import { useGameStore } from '../../store/gameStore';
import { usePlantStore } from '../../store/plantStore';
import type { PlantState } from '../../types/plant';
import { getHealMinutes, getVictims } from '../../utils/ailments';
import { Icon } from '../UI';

const SHOP = '/shop?category=treatments';
const buttonClass = 'btn w-full rounded-xl px-2 py-2 text-center text-xs flex-col !gap-1';

/** Одна напасть: как выглядит, чем лечить и как не допустить снова */
export const AilmentCard = ({ plant, id }: { plant: PlantState; id: string }) => {
  const { inventory, helpers, useTreatment: spendTreatment, releaseHelper } = useGameStore();
  const cureDisease = usePlantStore((s) => s.cureDisease);
  const { success, error } = useNotification();
  const ailment = findAilment(id);
  if (!ailment) return null;

  const helper = findHelper(ailment.helper);
  const isHelped = !!plant.helped?.includes(id);
  const isUneasy = !!helper?.isUneasy(plant.temperature, plant.humidity);
  const bottle = inventory.find((i) => i.type === 'treatment' && i.quantity > 0 && i.id === `treatment-${ailment.cure}`);
  const crew = helper && inventory.find((i) => i.id === helper.itemId && i.quantity > 0);
  const victims = getVictims(ailment.cure).filter((kind) => (helpers[kind] ?? 0) > 0);

  const cure = () => {
    if (!bottle || !spendTreatment(bottle.id)) return error(`Нужен ${ailment.cureName}`);
    cureDisease(plant.plantId, id);
    success(ailment.cured);
  };
  const release = () => {
    if (helper && releaseHelper(helper.itemId)) success(`${helper.name} уже в саду`);
  };

  return (
    <div className="rounded-xl bg-red-50 p-3 dark:bg-red-900/20">
      <p className="flex items-center gap-1.5 text-sm font-bold text-red-700 dark:text-red-300">
        <Icon name={ailment.icon} size="sm" /> {ailment.name}
      </p>
      <p className="mt-1 text-xs text-surface-600 dark:text-surface-300">{ailment.looks}</p>
      {isHelped && helper ? (
        <div className="mt-2 flex items-center gap-2 rounded-lg bg-green-100 p-2 text-xs text-green-800 dark:bg-green-900/40 dark:text-green-200">
          <img src={getEquipmentImage(helper.itemId)} alt="" className="h-9 w-9 object-contain" />
          <span>{helper.name}: справятся примерно за {getHealMinutes(plant, id, isUneasy)} мин. {isUneasy && helper.uneasyHint && `${helper.uneasyHint}.`}</span>
        </div>
      ) : (
        <div className="mt-2 grid grid-cols-2 gap-2">
          {bottle ? (
            <button type="button" className={`${buttonClass} btn-primary`} onClick={cure}>
              <img src={getEquipmentImage(bottle.id)} alt="" className="h-9 w-9 object-contain" />Обработать средством
            </button>
          ) : (
            <Link to={SHOP} className={`${buttonClass} btn-secondary`}>
              <img src={getEquipmentImage(`treatment-${ailment.cure}`)} alt="" className="h-9 w-9 object-contain opacity-70" />Купить {ailment.cureName}
            </Link>
          )}
          {helper && (crew ? (
            <button type="button" className={`${buttonClass} btn-primary`} onClick={release}>
              <img src={getEquipmentImage(helper.itemId)} alt="" className="h-9 w-9 object-contain" />Выпустить помощников
            </button>
          ) : (
            <Link to={SHOP} className={`${buttonClass} btn-secondary`}>
              <img src={getEquipmentImage(helper.itemId)} alt="" className="h-9 w-9 object-contain opacity-70" />Купить помощников
            </Link>
          ))}
        </div>
      )}
      {!isHelped && victims.length > 0 && (
        <p className="mt-2 text-xs font-medium text-amber-700 dark:text-amber-300">
          Осторожно: средство погубит и ваших помощников ({victims.map((kind) => findHelper(kind)?.name.toLowerCase()).join(', ')}).
        </p>
      )}
      <p className="mt-2 text-xs text-surface-500 dark:text-surface-400">Чтобы не вернулось: {ailment.prevention[0].toLowerCase() + ailment.prevention.slice(1)}. Урожай с больного растения теряет 10% качества.</p>
    </div>
  );
};
