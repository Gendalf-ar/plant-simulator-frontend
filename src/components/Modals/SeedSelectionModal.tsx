// src/components/Modals/SeedSelectionModal.tsx

import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useGameStore } from '../../store/gameStore';
import { usePlantStore } from '../../store/plantStore';
import { findStrain, getAllStrains } from '../../config/seeds/registry';
import { SeedPacket } from '../Art/SeedPacket';
import { Button, Icon } from '../UI';
import { SoilChoice } from '../Soil/SoilChoice';
import { chooseMix, getPotLiters } from '../../utils/soil';
import { isUnnamed } from '../../config/seeds/unnamed';
import { SeedShape } from '../Art/SeedShape';
import { RootChoice } from '../Garden/RootChoice';
import { getNow } from '../../utils/clock';
import { getDone } from '../../utils/sprouting';
import { canGraft, getGraftPrice } from '../../utils/graft';
import type { PlantingExtra } from '../../store/plantStore';
import { PartChoice, PlaceChoice } from '../Garden/PlaceChoice';
import { useNotification } from '../../hooks/useNotification';
import { choosePart, findPart, findSystem, getPartLeft, getPartNeed } from '../../utils/hydro';
import { formatCoins } from '../../utils/formatCoins';
import { StrainBadges } from '../UI/StrainTraits';
import { formatGrowthTime } from '../../utils/harvestReward';
import { willRipenInSeason } from '../../utils/weather';
import { describeNature } from '../../utils/nature';
import { StrainPicture } from '../Art/StrainPicture';
import { NatureTraits } from '../Plant/NatureTraits';
import { canGrowIn } from '../../utils/neighbors';
import { SEASON_BONUS } from '../../data/seasons';

interface SeedSelectionModalProps {
  onSelect: (strainId: string, soilId: string | null, potId: string | null, lineId?: string, extra?: PlantingExtra) => void;
  onClose: () => void;
  /** Смесь, с которой пришли со страницы замесов */
  startMixId?: string | null;
}

export const SeedSelectionModal = ({ onSelect, onClose, startMixId }: SeedSelectionModalProps) => {
  const { inventory, season, day, mixes, clones, tray } = useGameStore();
  const { buyEquipment } = useGameStore.getState();
  const { error } = useNotification();
  const { plants: here, parked } = usePlantStore();
  const plants = [...here, ...parked];
  const potIds = usePlantStore.getState().getFreePotIds();
  const [ownPotId, setPotId] = useState<string>();
  const potId = potIds.find((id) => id === ownPotId) ?? potIds[0] ?? null;
  const system = findSystem(potId);
  const potLiters = getPotLiters(potId);
  const [ownPartId, setPartId] = useState<string>();
  const { selectedStrainId, setSelectedStrainId } = usePlantStore();
  const availableStrains = getAllStrains().filter((strain) => {
    const item = inventory.find((i) => i.id === strain.id && i.type === 'seed');
    return item && item.quantity > 0;
  });
  const cuttings = clones.filter((c) => c.cuttings > 0 && findStrain(c.strainId));
  const [openedAt] = useState(getNow);
  const sprouts = tray.seeds.flatMap((seed) => {
    const strain = findStrain(seed.strainId);
    return strain ? [{ id: seed.id, strain, done: getDone(seed, strain, tray, Math.max(openedAt, tray.at)) }] : [];
  });
  /** Готовый корешок предлагаем первым */
  const firstSprout = sprouts.find((s) => s.done >= 1 && canGrowIn(s.strain.category, useGameStore.getState().selectedEquipment.boxId)) ?? (availableStrains.length + cuttings.length === 0 ? sprouts[0] : undefined);
  /** Черенок вместо семени */
  const [lineId, setLineId] = useState<string | undefined>(() => (!firstSprout && availableStrains.length === 0 ? cuttings[0]?.id : undefined));
  /** Проросшее семя с блюдца */
  const [sproutId, setSproutId] = useState(firstSprout?.id);
  const [rootId, setRootId] = useState<string>();
  // Прошлый выбор годится, только если такие семена ещё есть
  const [tempSelectedId, setTempSelectedId] = useState<string | null>(
    () => firstSprout?.strain.id ?? (availableStrains.find((s) => s.id === selectedStrainId) ?? availableStrains[0])?.id ?? cuttings[0]?.strainId ?? null
  );

  /** undefined – игрок не выбирал, и игра предлагает лучшую смесь для сорта */
  const [ownMixId, setOwnMixId] = useState<string | null | undefined>(startMixId ?? undefined);
  const boxId = useGameStore((s) => s.selectedEquipment.boxId);
  const hasPlain = useGameStore((s) => !!s.selectedEquipment.substrateId);
  const variety = findStrain(tempSelectedId ?? undefined)?.category;
  const isWrongPlace = !canGrowIn(variety, boxId);
  // Выбранной смеси могло не хватить на другой горшок
  const ownMix = ownMixId && mixes.some((m) => m.id === ownMixId && m.liters >= potLiters) ? ownMixId : ownMixId === null && hasPlain ? null : undefined;
  const mixId = ownMix !== undefined || !variety ? ownMix ?? null : chooseMix(mixes, variety, potLiters, hasPlain);
  const noSoil = !system && !mixId && !hasPlain;

  // Чего не хватает для системы, докупаем при посадке
  const partId = system && (system.hydro.parts.find((id) => id === ownPartId) ?? choosePart(system, tempSelectedId, inventory, plants));
  const part = findPart(partId);
  const missing = part ? getPartNeed(part, tempSelectedId) - getPartLeft(part, inventory, plants) : 0;
  const packs = part && missing > 0 ? Math.ceil(missing / part.packSize) : 0;
  const scion = findStrain(tempSelectedId ?? undefined);
  const root = canGraft(scion, findStrain(rootId)) ? rootId : undefined;
  const packsPrice = packs * (part?.price ?? 0);
  const graftPrice = root && scion ? getGraftPrice(scion) : 0;

  const handleSelect = (strainId: string, newLineId?: string, newSproutId?: string) => {
    setLineId(newLineId);
    setSproutId(newSproutId);
    console.log('[SeedSelectionModal] Выбран сорт с id:', strainId);
    setTempSelectedId(strainId);
    // Смесь, с которой пришли сажать, остаётся: её выбрали нарочно
    setOwnMixId(startMixId ?? undefined);
    // Сразу устанавливаем в стор, чтобы не терять
    if (!newLineId && !newSproutId) setSelectedStrainId(strainId);
  };

  const handleConfirm = () => {
    if (tempSelectedId) {
      console.log('[SeedSelectionModal] Подтверждён сорт с id:', tempSelectedId);
      if (graftPrice > 0 && useGameStore.getState().profile.coins < graftPrice + packsPrice) { error(`Не хватает монет: прививка стоит ${formatCoins(graftPrice)}`); return; }
      if (part && packs > 0) {
        if (useGameStore.getState().profile.coins < packsPrice) { error(`Не хватает монет: ${part.name} стоит ${formatCoins(packsPrice)}`); return; }
        for (let i = 0; i < packs; i++) buyEquipment('hydroPart', part.id);
      }
      onSelect(tempSelectedId, system ? partId : mixId, potId, lineId, { sproutId, rootId: root });
    } else {
      alert('Выберите сорт');
    }
  };

  // Если доступных сортов нет – показываем сообщение
  if (availableStrains.length === 0 && cuttings.length === 0 && sprouts.length === 0) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-surface-900/60 backdrop-blur-sm p-4">
        <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl">
          <h2 className="text-xl font-bold text-gray-800 mb-4">Нет семян</h2>
          <p className="text-sm text-gray-500">В инвентаре нет семян. Купите их в магазине.</p>
          <Button variant="primary" className="mt-4 w-full" onClick={onClose}>
            Закрыть
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-surface-900/60 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl max-w-md w-full max-h-[92vh] flex flex-col overflow-y-auto p-5 shadow-2xl">
        <div className="flex justify-between items-start mb-4">
          <h2 className="text-xl font-bold text-gray-800">
            <Icon name="plant.seed" size="lg" className="mr-2" />
            Что посадить
          </h2>
          <button onClick={onClose} aria-label="Закрыть" className="shrink-0 w-9 h-9 rounded-full bg-surface-100 dark:bg-surface-700 text-surface-600 dark:text-surface-200 text-base font-bold">
            ✕
          </button>
        </div>

        <div className="min-h-[11rem] flex-1 overflow-y-auto space-y-2">
          {sprouts.length > 0 && <h3 className="text-sm font-bold text-surface-700 dark:text-surface-200">С блюдца</h3>}
          {sprouts.map(({ id, strain, done }) => (
            <button key={id} type="button" aria-pressed={sproutId === id} onClick={() => handleSelect(strain.id, undefined, id)} className={`flex w-full items-center gap-3 rounded-lg border-2 p-3 text-left transition ${sproutId === id ? 'border-green-500 bg-green-50' : 'border-gray-200 hover:border-gray-400'}`}>
              <svg viewBox="-17 -17 34 34" aria-hidden="true" className="h-10 w-10 shrink-0"><SeedShape variety={strain.category} /></svg>
              <span className="min-w-0 flex-1">
                <span className="block font-medium text-surface-800 dark:text-surface-100">{strain.name}</span>
                <span className="block text-xs text-gray-500">{done >= 1 ? 'Корешок готов, сразу станет ростком' : `Проросло на ${Math.floor(done * 100)}%, остальное дорастёт в земле`}</span>
                {!canGrowIn(strain.category, boxId) && <span className="block text-xs font-medium text-amber-700 dark:text-amber-300">Не для гроубокса: только улица или теплица</span>}
              </span>
            </button>
          ))}
          {cuttings.length > 0 && <h3 className="text-sm font-bold text-surface-700 dark:text-surface-200">Черенки</h3>}
          {cuttings.map((line) => (
            <div key={line.id} className={`rounded-lg border-2 transition ${lineId === line.id ? 'border-green-500 bg-green-50' : 'border-gray-200 hover:border-gray-400'}`}>
              <button type="button" aria-pressed={lineId === line.id} onClick={() => handleSelect(line.strainId, line.id)} className="flex w-full items-center gap-3 p-3 text-left">
                <StrainPicture strainId={line.strainId} className="h-12 w-12 shrink-0" />
                <span className="min-w-0 flex-1">
                  <span className="block font-medium text-surface-800 dark:text-surface-100">{line.name}</span>
                  <span className="block text-xs text-gray-500">{describeNature(line.nature)}, черенков: {line.cuttings}</span>
                  {!canGrowIn(findStrain(line.strainId)?.category, boxId) && <span className="block text-xs font-medium text-amber-700 dark:text-amber-300">Не для гроубокса: только улица или теплица</span>}
                </span>
              </button>
              {lineId === line.id && <div className="px-3 pb-3"><NatureTraits nature={line.nature} /></div>}
            </div>
          ))}
          {cuttings.length + sprouts.length > 0 && availableStrains.length > 0 && <h3 className="pt-2 text-sm font-bold text-surface-700 dark:text-surface-200">Семена</h3>}
          {availableStrains.map((strain) => {
            const isSelected = !lineId && !sproutId && tempSelectedId === strain.id;
            const count = inventory.find(i => i.id === strain.id && i.type === 'seed')?.quantity || 0;
            return (
              <div
                key={strain.id}
                onClick={() => handleSelect(strain.id)}
                className={`p-3 rounded-lg border-2 cursor-pointer transition ${
                  isSelected ? 'border-green-500 bg-green-50' : 'border-gray-200 hover:border-gray-400'
                }`}
              >
                <div className="flex justify-between items-center gap-3">
                  <SeedPacket strainId={strain.id} className="w-12 h-12 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-surface-800 dark:text-surface-100">{strain.name}</p>
                    <p className="text-xs text-gray-500">{isUnnamed(strain.id) ? 'Подпись стёрлась. Вырастите и узнайте сорт по приметам' : `${count} шт. в инвентаре, растёт ${formatGrowthTime(strain)}`}</p>
                    {!isUnnamed(strain.id) && willRipenInSeason(season, day, strain) && (
                      <p className="text-xs font-medium text-green-700 dark:text-green-400">Должен созреть в свой сезон: цена выше на {Math.round((SEASON_BONUS - 1) * 100)}%</p>
                    )}
                    {!canGrowIn(strain.category, boxId) && <p className="text-xs font-medium text-amber-700 dark:text-amber-300">Не для гроубокса: только улица или теплица</p>}
                    <StrainBadges strain={strain} />
                  </div>
                  <Icon
                    name={isSelected ? 'common.success' : 'plant.seed'}
                    size="md"
                    className={isSelected ? 'text-green-500' : 'text-gray-300'}
                  />
                </div>
              </div>
            );
          })}
        </div>

        {scion && <RootChoice key={scion.id} scion={scion} value={root} onChange={setRootId} />}
        <PlaceChoice ids={potIds} value={potId} onChange={setPotId} />
        {system && partId && tempSelectedId && <PartChoice system={system} strainId={tempSelectedId} value={partId} onChange={setPartId} />}
        {variety && !system && <SoilChoice variety={variety} liters={potLiters} value={mixId} onChange={setOwnMixId} />}

        {isWrongPlace && <p className="mt-2 text-xs text-red-600 dark:text-red-300">Подсолнуху нужны солнце и высота, в гроубоксе он не поместится. Посадите его в открытом грунте или в теплице.</p>}
        {noSoil && !isWrongPlace && <p className="mt-2 text-xs text-red-600 dark:text-red-300">В этот горшок нужно {potLiters} л земли. Замесите ещё или выберите горшок поменьше.</p>}

        {availableStrains.length > 0 && <Link to="/seeds" className="mt-2 text-center text-xs underline text-surface-600 dark:text-surface-300">Прорастить семена заранее</Link>}
        <div className="flex gap-2 mt-4">
          <Button variant="primary" className="flex-1" onClick={handleConfirm} disabled={!tempSelectedId || noSoil || isWrongPlace}>
            {packs > 0 ? `Купить и посадить, ${formatCoins(packsPrice)}` : 'Посадить'}
          </Button>
          <Button variant="outline" className="flex-1" onClick={onClose}>
            Отмена
          </Button>
        </div>
      </div>
    </div>
  );
};