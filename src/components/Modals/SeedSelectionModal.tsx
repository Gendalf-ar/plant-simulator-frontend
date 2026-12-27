// src/components/Modals/SeedSelectionModal.tsx

import { useState } from 'react';
import { useGameStore } from '../../store/gameStore';
import { usePlantStore } from '../../store/plantStore';
import { getAllStrains } from '../../config/seeds/registry';
import { SeedPacket } from '../Art/SeedPacket';
import { Button, Icon } from '../UI';
import { SoilChoice } from '../Soil/SoilChoice';
import { chooseMix, getPotLiters } from '../../utils/soil';
import { StrainBadges } from '../UI/StrainTraits';
import { formatGrowthTime } from '../../utils/harvestReward';
import { willRipenInSeason } from '../../utils/weather';
import { SEASON_BONUS } from '../../data/seasons';

interface SeedSelectionModalProps {
  onSelect: (strainId: string, mixId: string | null) => void;
  onClose: () => void;
}

export const SeedSelectionModal = ({ onSelect, onClose }: SeedSelectionModalProps) => {
  const { inventory, season, day, mixes } = useGameStore();
  const potLiters = getPotLiters(usePlantStore((s) => s.getFreePotId()));
  const { selectedStrainId, setSelectedStrainId } = usePlantStore();
  const availableStrains = getAllStrains().filter((strain) => {
    const item = inventory.find((i) => i.id === strain.id && i.type === 'seed');
    return item && item.quantity > 0;
  });
  // Прошлый выбор годится, только если такие семена ещё есть
  const [tempSelectedId, setTempSelectedId] = useState<string | null>(
    () => (availableStrains.find((s) => s.id === selectedStrainId) ?? availableStrains[0])?.id ?? null
  );

  /** undefined – игрок не выбирал, и игра предлагает лучшую смесь для сорта */
  const [ownMixId, setOwnMixId] = useState<string | null>();
  const variety = availableStrains.find((s) => s.id === tempSelectedId)?.category;
  const mixId = ownMixId !== undefined || !variety ? ownMixId ?? null : chooseMix(mixes, variety, potLiters);

  const handleSelect = (strainId: string) => {
    console.log('[SeedSelectionModal] Выбран сорт с id:', strainId);
    setTempSelectedId(strainId);
    setOwnMixId(undefined);
    // Сразу устанавливаем в стор, чтобы не терять
    setSelectedStrainId(strainId);
  };

  const handleConfirm = () => {
    if (tempSelectedId) {
      console.log('[SeedSelectionModal] Подтверждён сорт с id:', tempSelectedId);
      onSelect(tempSelectedId, mixId);
    } else {
      alert('Выберите сорт');
    }
  };

  // Если доступных сортов нет – показываем сообщение
  if (availableStrains.length === 0) {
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
      <div className="bg-white rounded-2xl max-w-md w-full max-h-[80vh] flex flex-col p-6 shadow-2xl">
        <div className="flex justify-between items-start mb-4">
          <h2 className="text-xl font-bold text-gray-800">
            <Icon name="plant.seed" size="lg" className="mr-2" />
            Выберите сорт для посадки
          </h2>
          <button onClick={onClose} aria-label="Закрыть" className="shrink-0 w-9 h-9 rounded-full bg-surface-100 dark:bg-surface-700 text-surface-600 dark:text-surface-200 text-base font-bold">
            ✕
          </button>
        </div>

        <div className="flex-1 overflow-y-auto space-y-2">
          {availableStrains.map((strain) => {
            const isSelected = tempSelectedId === strain.id;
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
                    <p className="font-medium">{strain.name}</p>
                    <p className="text-xs text-gray-500">{count} шт. в инвентаре, растёт {formatGrowthTime(strain)}</p>
                    {willRipenInSeason(season, day, strain) && (
                      <p className="text-xs font-medium text-green-700 dark:text-green-400">Должен созреть в свой сезон: цена выше на {Math.round((SEASON_BONUS - 1) * 100)}%</p>
                    )}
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

        {variety && <SoilChoice variety={variety} liters={potLiters} value={mixId} onChange={setOwnMixId} />}

        <div className="flex gap-2 mt-4">
          <Button variant="primary" className="flex-1" onClick={handleConfirm} disabled={!tempSelectedId}>
            Посадить
          </Button>
          <Button variant="outline" className="flex-1" onClick={onClose}>
            Отмена
          </Button>
        </div>
      </div>
    </div>
  );
};