import { Link, useNavigate } from 'react-router-dom';
import { useGameStore } from '../../store/gameStore';
import { usePlantStore } from '../../store/plantStore';
import { useNotification } from '../../hooks/useNotification';
import { getFreeInventory } from '../../utils/gardens';
import { shopService } from '../../services/shopService';
import { getEquipSlot, getRequiredEquipmentLevel } from '../../utils/equipSlot';
import { getEquipmentImage, seedImages } from '../../data/imagePaths';
import { getPotLiters, hasSoilFor } from '../../utils/soil';
import { blocksBox } from '../../utils/neighbors';
import { Button } from '../UI';

const REQUIRED = [
  { slot: 'box', key: 'boxId', label: 'Бокс', image: 'box-open' },
  { slot: 'pot', key: 'potId', label: 'Горшок', image: 'pot-small' },
  { slot: 'substrate', key: 'substrateId', label: 'Субстрат', image: 'substrate-soil-universal' },
] as const;

/** Чего не хватает для посадки и как это получить в одно нажатие */
export const PlantingSetup = () => {
  const { inventory, selectedEquipment, profile, equipItem, mixes, clones, tray, parkedGarden } = useGameStore();
  // Самое просторное место первым: старый бокс мог остаться в инвентаре
  const free = getFreeInventory(inventory, parkedGarden);
  const places = (id: string) => shopService.getById(id)?.price ?? 0;
  const { success } = useNotification();
  const navigate = useNavigate();
  const freePotId = usePlantStore((s) => s.getFreePotId());
  const potsBusy = !!selectedEquipment.potId && !freePotId;

  // Своей смеси хватает на горшок – покупать субстрат незачем
  const hasSoil = hasSoilFor(usePlantStore.getState().getFreePotIds(), mixes, selectedEquipment.substrateId);
  const missing = REQUIRED.filter(({ key }) => (key === 'substrateId' ? !hasSoil : !selectedEquipment[key]));
  const mostMix = Math.max(0, ...mixes.map((m) => m.liters));
  const hasSeeds = inventory.some((i) => i.type === 'seed' && i.quantity > 0) || clones.some((c) => c.cuttings > 0) || tray.seeds.length > 0;
  if (missing.length === 0 && hasSeeds && !potsBusy) return null;

  return (
    <div className="mt-3 bg-white dark:bg-surface-800 rounded-xl shadow-card p-4">
      <h3 className="font-semibold text-surface-800 dark:text-surface-100 mb-3">Что нужно для посадки</h3>
      <div className="space-y-3">
        {missing.map(({ slot, label, image }) => {
          const owned = (slot === 'box' ? [...free].sort((a, b) => places(b.id) - places(a.id)) : free).find(
            (i) => getEquipSlot(i.id) === slot && i.quantity > 0 && (slot !== 'box' || !blocksBox(usePlantStore.getState().plants, i.id)) && getRequiredEquipmentLevel(i.id) <= profile.level
          );
          return (
            <div key={slot} className="flex items-center gap-3">
              <img loading="lazy" fetchPriority="low" src={getEquipmentImage(owned?.id ?? image)} alt="" className="w-10 h-10 object-contain" />
              <span className="flex-1 text-sm text-surface-700 dark:text-surface-200">
                {owned?.name ?? label}
                {slot === 'substrate' && mostMix > 0 && freePotId && (
                  <span className="block text-xs text-surface-500 dark:text-surface-400">Своей смеси {mostMix} л, а в горшок нужно {getPotLiters(freePotId)} л. <Link to="/soil" className="underline">Замесить ещё</Link></span>
                )}
              </span>
              {owned ? (
                <Button size="sm" onClick={() => { equipItem(slot, owned.id); success(`${owned.name} экипирован`); }}>
                  Экипировать
                </Button>
              ) : (
                <Button size="sm" variant="secondary" onClick={() => navigate('/shop')}>В магазин</Button>
              )}
            </div>
          );
        })}
        {potsBusy && (
          <div className="flex items-center gap-3">
            <img loading="lazy" fetchPriority="low" src={getEquipmentImage('pot-small')} alt="" className="w-10 h-10 object-contain" />
            <span className="flex-1 text-sm text-surface-700 dark:text-surface-200">Ещё один горшок: все заняты растениями</span>
            <Button size="sm" variant="secondary" onClick={() => navigate('/shop')}>В магазин</Button>
          </div>
        )}
        {!hasSeeds && (
          <div className="flex items-center gap-3">
            <img loading="lazy" fetchPriority="low" src={seedImages.tomato} alt="" className="w-10 h-10 object-contain" />
            <span className="flex-1 text-sm text-surface-700 dark:text-surface-200">Семена</span>
            <Button size="sm" variant="secondary" onClick={() => navigate('/shop')}>В магазин</Button>
          </div>
        )}
      </div>
    </div>
  );
};
