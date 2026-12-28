// src/pages/Garden.tsx

import { useEffect, useRef, useState } from 'react';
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
import { HelpersCard } from '../components/Garden/HelpersCard';
import { CopperCan } from '../components/Garden/CopperCan';
import GardenScene from '../components/Garden/GardenScene';
import { PlantingSetup } from '../components/Garden/PlantingSetup';
import { CoinFlight, CountUp, HarvestCelebration } from '../components/Garden/HarvestCelebration';
import type { PlantState } from '../types/plant';
import { usePlantCare } from '../hooks/usePlantCare';
import { useTutorialStep } from '../hooks/useTutorial';
import { Estate } from '../components/Garden/Estate';
import { TodoCard } from '../components/Garden/TodoCard';
import { TutorialCard } from '../components/Garden/TutorialCard';
import { WeatherButton, WeatherModal } from '../components/Garden/WeatherModal';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import type { KeepMethod } from '../utils/rosin';
import { HarvestChoice } from '../components/Garden/HarvestChoice';
import { PantryChoice } from '../components/Kitchen/PantryChoice';
import { isEdible, KITCHEN_LEVEL } from '../data/recipes';
import { PlantVariety } from '../types/plant';
import { HarvestKit } from '../components/Rewards/HarvestKit';
import type { PlantNeed } from '../utils/plantNeeds';
import { hasSoilFor } from '../utils/soil';
import { useNotification } from '../hooks/useNotification';

export const Garden = () => {
  const { plants, plantSeed, harvest, previewHarvest, getFreePotId, getFreePotIds } = usePlantStore();
  const currentPlants = usePlantGrowth();
  const { day, selectedEquipment, inventory, profile, pantryChoice, getPantryProblem, mixes } = useGameStore();
  const { error, success } = useNotification();
  const { water, feed, flush } = usePlantCare();
  const tutorialStep = useTutorialStep();

  const [selectedPlantId, setSelectedPlantId] = useState<string | null>(null);
  const [showEquipmentModal, setShowEquipmentModal] = useState(false);
  // Со страницы замесов приходят сразу сажать в выбранную смесь
  const [startMixId] = useState<string | null>((useLocation().state as { mixId?: string } | null)?.mixId ?? null);
  const [showSeedModal, setShowSeedModal] = useState(startMixId !== null);
  const navigate = useNavigate();
  useEffect(() => {
    if (startMixId) navigate('/', { replace: true });
  }, [startMixId, navigate]);
  const [showWeather, setShowWeather] = useState(false);

  const [harvested, setHarvested] = useState<HarvestResult | null>(null);
  const [coinTarget, setCoinTarget] = useState<DOMRect | null>(null);
  const coinsRef = useRef<HTMLSpanElement>(null);
  const reducedMotion = useReducedMotion();

  const [choosingId, setChoosingId] = useState<string | null>(null);
  const [pantryId, setPantryId] = useState<string | null>(null);

  const collect = (plantId: string, keep?: KeepMethod) => {
    setChoosingId(null);
    setPantryId(null);
    const result = harvest(plantId, keep);
    if (!result) return;
    setSelectedPlantId(null);
    setHarvested(result);
  };

  const handleHarvest = (plantId: string) => {
    const preview = previewHarvest(plantId);
    if (!preview) return;
    const variety = preview.strain.category;
    if (variety === PlantVariety.WEED) return setChoosingId(plantId);
    const canCook = profile.level >= KITCHEN_LEVEL && isEdible(variety);
    if (!canCook || pantryChoice[variety] === 'sell') collect(plantId);
    // Места нет – спрашиваем снова, чтобы урожай не продался сам
    else if (pantryChoice[variety] === 'keep' && !getPantryProblem(variety)) collect(plantId, 'pantry');
    else setPantryId(plantId);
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

  const hasPlants = displayPlants.length > 0;
  const remainingSlots = usePlantStore.getState().getRemainingSlots();
  const hasPot = !!getFreePotId();
  const hasSubstrate = hasSoilFor(getFreePotIds(), mixes, selectedEquipment.substrateId);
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
              <Icon name="ui.garden" size="lg" className="mr-2 hidden min-[400px]:inline-block" /> Сад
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
            <WeatherButton onClick={() => setShowWeather(true)} />
            <Link to="/help" aria-label="Как играть" className="w-9 h-9 rounded-full bg-primary-200 dark:bg-primary-800 ring-2 ring-white dark:ring-surface-700 flex items-center justify-center text-primary-800 dark:text-primary-200 font-bold">?</Link>
          </div>
        </div>

        {tutorialStep && <TutorialCard step={tutorialStep} />}
        <HarvestKit />

        {/* Бокс с растением */}
        <div className="relative">
          <GardenScene
            onPlantClick={handlePlantClick}
            onNeed={handleNeed}
          />
        </div>
        <CopperCan plants={displayPlants} />
        <HelpersCard />
        {!tutorialStep && <TodoCard plants={displayPlants} onNeed={handleNeed} />}

        {/* Список растений */}
        {hasPlants ? (
          <div className="mt-4 space-y-3">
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
          <div className="text-center mt-6">
            <p className="text-surface-500 text-lg">Пока нет растений</p>
            <p className="text-sm text-surface-400 mt-1">{canPlant ? 'Нажмите «Посадить семя»' : 'Подготовьте всё для посадки'}</p>
          </div>
        )}

        {/* Кнопка посадки */}
        {remainingSlots === 0 ? (
          <p className="mt-3 text-center text-sm text-surface-400">Свободных мест нет. Соберите урожай или купите бокс побольше</p>
        ) : (
          <>
            {canPlant && (
              <div className="mt-3">
                <Button onClick={() => setShowSeedModal(true)} size="lg" className={`w-full ${tutorialStep === 'plant' ? 'tutorial-target' : ''}`} variant="primary">
                  <Icon name="plant.seed" size="md" /> Посадить семя
                </Button>
              </div>
            )}
            <PlantingSetup />
          </>
        )}


        {!tutorialStep && <Estate />}

        {/* Информация о боксе */}
        <div className="mt-4">{renderBoxInfo()}</div>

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
        {showWeather && <WeatherModal onClose={() => setShowWeather(false)} />}
        {showSeedModal && canPlant && remainingSlots > 0 && (
          <SeedSelectionModal
            startMixId={startMixId}
            onSelect={(strainId, soilId, potId) => {
              console.log('[Garden] Выбран сорт с id:', strainId);
              setShowSeedModal(false);
              const res = plantSeed(day, strainId, soilId, potId);
              if (!res) error('Не удалось посадить. Проверьте наличие семян.');
              else success('Семя посажено!');
            }}
            onClose={() => setShowSeedModal(false)}
          />
        )}
      </div>
      {choosingId && <HarvestChoice plantId={choosingId} onChoose={(keep) => collect(choosingId, keep)} onClose={() => setChoosingId(null)} />}
      {pantryId && <PantryChoice plantId={pantryId} onChoose={(keep) => collect(pantryId, keep)} onClose={() => setPantryId(null)} />}
      {harvested && !coinTarget && <HarvestCelebration result={harvested} onClose={collectCoins} />}
      {coinTarget && (
        <CoinFlight target={coinTarget} onDone={() => { setCoinTarget(null); setHarvested(null); }} />
      )}
      <TabBar />
    </div>
  );
};