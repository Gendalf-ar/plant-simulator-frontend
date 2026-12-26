// src/pages/Garden.tsx

import { useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { usePlantStore } from '../store/plantStore';
import type { HarvestResult } from '../store/plantStore';
import { usePlantGrowth } from '../hooks/usePlantGrowth';
import { useGameStore } from '../store/gameStore';
import {
  Button,
  Icon,
  EnvironmentStats,
  TabBar,
} from '../components/UI';
import { PlantCard } from '../components/Plant/PlantCard';
import { PlantInfoModal } from '../components/Modals/PlantInfoModal';
import { EquipmentListModal } from '../components/Modals/EquipmentListModal';
import { SeedSelectionModal } from '../components/Modals/SeedSelectionModal';
import { PlantRecommendations } from '../components/UI/PlantRecommendations';
import GardenScene from '../components/Garden/GardenScene';
import { PlantingSetup } from '../components/Garden/PlantingSetup';
import { CoinFlight, CountUp, HarvestCelebration } from '../components/Garden/HarvestCelebration';
import type { PlantState } from '../types/plant';
import { usePlantCare } from '../hooks/usePlantCare';
import { useTutorialStep } from '../hooks/useTutorial';
import { TutorialCard } from '../components/Garden/TutorialCard';
import { WeatherCard } from '../components/Garden/WeatherCard';
import type { KeepMethod } from '../utils/rosin';
import { HarvestChoice } from '../components/Garden/HarvestChoice';
import { WorkshopLink } from '../components/Garden/WorkshopLink';
import { PlantVariety } from '../types/plant';
import { DecorLink } from '../components/Decor/DecorLink';
import { EventLink } from '../components/Rewards/EventLink';
import { OrdersLink } from '../components/Garden/OrdersLink';
import type { PlantNeed } from '../utils/plantNeeds';
import { useNotification } from '../hooks/useNotification';

export const Garden = () => {
  const { plants, plantSeed, harvest, previewHarvest, getFreePotId } = usePlantStore();
  const currentPlants = usePlantGrowth();
  const { day, selectedEquipment, inventory, profile } = useGameStore();
  const { error, success } = useNotification();
  const { water, feed, flush } = usePlantCare();
  const tutorialStep = useTutorialStep();

  const [selectedPlantId, setSelectedPlantId] = useState<string | null>(null);
  const [showEquipmentModal, setShowEquipmentModal] = useState(false);
  const [showSeedModal, setShowSeedModal] = useState(false);

  const [harvested, setHarvested] = useState<HarvestResult | null>(null);
  const [coinTarget, setCoinTarget] = useState<DOMRect | null>(null);
  const coinsRef = useRef<HTMLSpanElement>(null);
  const reducedMotion = useReducedMotion();

  const [choosingId, setChoosingId] = useState<string | null>(null);

  const collect = (plantId: string, keep?: KeepMethod) => {
    setChoosingId(null);
    const result = harvest(plantId, keep);
    if (!result) return;
    setSelectedPlantId(null);
    setHarvested(result);
  };

  const handleHarvest = (plantId: string) => {
    const preview = previewHarvest(plantId);
    if (!preview) return;
    if (preview.strain.category === PlantVariety.WEED) setChoosingId(plantId);
    else collect(plantId);
  };

  const handleNeed = (plant: PlantState, need: PlantNeed) => {
    if (need.kind === 'harvest') handleHarvest(plant.plantId);
    else if (need.kind === 'water') water(plant);
    else if (need.kind === 'feed') feed(plant);
    else if (need.kind === 'flush') flush(plant);
    else setSelectedPlantId(plant.plantId);
  };

  // Монеты уже начислены, но счётчик растёт, только когда они до него долетят
  const pendingCoins = harvested?.coins ?? 0;
  const collectCoins = () => {
    const rect = coinsRef.current?.getBoundingClientRect();
    if (rect && !reducedMotion && pendingCoins > 0) setCoinTarget(rect);
    else setHarvested(null);
  };

  const displayPlants = currentPlants.length > 0 ? currentPlants : plants;

  const tgUser = (window as any).Telegram?.WebApp?.initDataUnsafe?.user;
  const userInitial = tgUser?.first_name?.[0] || tgUser?.username?.[0] || '?';

  const hasPlants = displayPlants.length > 0;
  const remainingSlots = usePlantStore.getState().getRemainingSlots();
  const hasPot = !!getFreePotId();
  const hasSubstrate = !!selectedEquipment.substrateId;
  const hasBox = !!selectedEquipment.boxId;

  const canPlant = hasBox && hasPot && hasSubstrate
    && inventory.some((i) => i.type === 'seed' && i.quantity > 0);

  const handlePlantClick = (index: number) => {
    const activePlant = displayPlants[index];
    if (activePlant) setSelectedPlantId(activePlant.plantId);
  };

  const handleCardClick = (plant: PlantState) => {
    setSelectedPlantId(plant.plantId);
  };

  const handleCloseModal = () => {
    setSelectedPlantId(null);
  };

  const renderBoxInfo = () => {
    if (!hasBox) return null;
    const box = useGameStore.getState().inventory.find(i => i.id === selectedEquipment.boxId);
    return (
      <div className="bg-white dark:bg-surface-800 rounded-xl shadow-card p-3 mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Icon name="equipment.box" size="sm" />
          <span className="text-sm font-medium text-surface-700 dark:text-surface-300">Бокс:</span>
          {box ? (
            <span className="text-sm font-semibold text-surface-800 dark:text-surface-200">
              {box.name}
            </span>
          ) : (
            <span className="text-sm text-red-500">Не найден</span>
          )}
        </div>
        <span className="text-xs text-surface-400">
          Свободно мест: {remainingSlots}
        </span>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gradient-green pb-28">
      <div className="max-w-md mx-auto px-4 py-6">
        {/* Шапка */}
        <div className="flex justify-between items-center mb-4">
          <div className="flex items-center gap-2">
            <h1 className="page-title">
              <Icon name="ui.garden" size="lg" className="mr-2" /> Сад
            </h1>
            <button
              onClick={() => setShowEquipmentModal(true)}
              aria-label="Экипированное оборудование"
              className="tile w-9 h-9"
              title="Экипированное оборудование"
            >
              <Icon name="ui.settings" size="md" />
            </button>
          </div>
          <div className="flex items-center gap-2">
            <span
              ref={coinsRef}
              className="text-sm font-bold tabular-nums text-surface-800 dark:text-surface-100 bg-white dark:bg-surface-800 pl-1.5 pr-3 py-1.5 rounded-full shadow-card flex items-center gap-1"
            >
              <Icon name="common.coins" size="md" className="-my-1" />
              <CountUp value={profile.coins - pendingCoins} />
            </span>
            <motion.span
              key={remainingSlots}
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="text-sm font-bold text-surface-700 dark:text-surface-200 bg-white dark:bg-surface-800 px-2.5 py-1.5 rounded-full shadow-card flex items-center gap-1"
            >
              <Icon name="plant.seed" size="sm" />
              {displayPlants.length}/{displayPlants.length + remainingSlots}
            </motion.span>
            <div className="w-9 h-9 rounded-full bg-primary-200 dark:bg-primary-800 ring-2 ring-white dark:ring-surface-700 flex items-center justify-center text-primary-800 dark:text-primary-200 font-semibold text-sm">
              {userInitial}
            </div>
          </div>
        </div>

        {/* Бокс с растением */}
        <div className="relative">
          <GardenScene
            onPlantClick={handlePlantClick}
            onNeed={handleNeed}
          />
        </div>

        {tutorialStep && <TutorialCard step={tutorialStep} />}
        <WeatherCard />
        {!tutorialStep && <EventLink className="mt-3" />}
        {!tutorialStep && <OrdersLink />}
        {!tutorialStep && <WorkshopLink />}

        {/* Список растений */}
        {hasPlants ? (
          <div className="my-4 space-y-3">
            {displayPlants.map((plant, i) => (
              <motion.div
                key={plant.plantId}
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.3 }}
              >
                <PlantCard plant={plant} onInfoClick={handleCardClick} onHarvest={handleHarvest} hint={i === 0 ? tutorialStep : null} />
              </motion.div>
            ))}
          </div>
        ) : (
          <div className="text-center my-8">
            <p className="text-surface-500 text-lg">Пока нет растений</p>
            <p className="text-sm text-surface-400 mt-1">{canPlant ? 'Нажмите «Посадить семя»' : 'Подготовьте всё для посадки'}</p>
          </div>
        )}

        {/* Информация о боксе */}
        {renderBoxInfo()}
        {!tutorialStep && <DecorLink />}

        {/* Кнопка посадки */}
        {remainingSlots === 0 ? (
          <p className="mt-6 text-center text-sm text-surface-400">Свободных мест нет. Соберите урожай или купите бокс побольше</p>
        ) : (
          <>
            {canPlant && (
              <div className="mt-6">
                <Button onClick={() => setShowSeedModal(true)} size="lg" className={`w-full ${tutorialStep === 'plant' ? 'tutorial-target' : ''}`} variant="primary">
                  <Icon name="plant.seed" size="md" /> Посадить семя
                </Button>
              </div>
            )}
            <PlantingSetup />
          </>
        )}

        {/* Климат и рекомендации */}
        <div className="mt-4">
          <EnvironmentStats />
          <PlantRecommendations />
        </div>

        {/* Модалки */}
        {selectedPlantId && (
          <PlantInfoModal
            plants={displayPlants}
            initialIndex={displayPlants.findIndex(p => p.plantId === selectedPlantId)}
            onClose={handleCloseModal}
            onHarvest={handleHarvest}
          />
        )}
        {showEquipmentModal && (
          <EquipmentListModal onClose={() => setShowEquipmentModal(false)} />
        )}
        {showSeedModal && (
          <SeedSelectionModal
            onSelect={(strainId) => {
              console.log('[Garden] Выбран сорт с id:', strainId);
              setShowSeedModal(false);
              const res = plantSeed(day, strainId);
              if (!res) error('Не удалось посадить. Проверьте наличие семян.');
              else success('Семя посажено!');
            }}
            onClose={() => setShowSeedModal(false)}
          />
        )}
      </div>
      {choosingId && <HarvestChoice plantId={choosingId} onChoose={(keep) => collect(choosingId, keep)} onClose={() => setChoosingId(null)} />}
      {harvested && !coinTarget && <HarvestCelebration result={harvested} onClose={collectCoins} />}
      {coinTarget && (
        <CoinFlight target={coinTarget} onDone={() => { setCoinTarget(null); setHarvested(null); }} />
      )}
      <TabBar />
    </div>
  );
};