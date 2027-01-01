// src/pages/Garden.tsx

import { Suspense, useEffect, useRef, useState } from 'react';
import { m as motion, useReducedMotion } from 'framer-motion';
import { isUnnamed } from '../config/seeds/unnamed';
import { usePlantStore } from '../store/plantStore';
import type { HarvestResult } from '../store/plantStore';
import { useLearning } from '../hooks/useLearning';
import { useGameStore } from '../store/gameStore';
import {
  Button,
  Icon,
  EnvironmentStats,
  TabBar,
} from '../components/UI';
import { PlantCard } from '../components/Plant/PlantCard';
import { WindowLoading } from '../components/Layout/WindowLoading';
import { PlantRecommendations } from '../components/UI/PlantRecommendations';
import { HelpersCard } from '../components/Garden/HelpersCard';
import { CopperCan } from '../components/Garden/CopperCan';
import GardenScene from '../components/Garden/GardenScene';
import { PlantingSetup } from '../components/Garden/PlantingSetup';
import { CoinFlight, CountUp } from '../components/Garden/Coins';
import type { PlantState } from '../types/plant';
import { usePlantCare } from '../hooks/usePlantCare';
import { useTutorialStep } from '../hooks/useTutorial';
import { getSettingsLink } from '../utils/settingsLink';
import { ProfileLink } from '../components/Garden/ProfileLink';
import { Estate } from '../components/Garden/Estate';
import { GardenSwitch } from '../components/Garden/GardenSwitch';
import { SceneActions } from '../components/Garden/SceneActions';
import { HintCard } from '../components/UI/HintCard';
import { LeavingButton } from '../components/Garden/LeavingButton';
import { TodoCard } from '../components/Garden/TodoCard';
import { TutorialCard } from '../components/Garden/TutorialCard';
import { WeatherButton } from '../components/Garden/WeatherButton';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import type { KeepMethod } from '../utils/rosin';
import { isEdible, KITCHEN_LEVEL } from '../data/recipes';
import { PlantVariety } from '../types/plant';
import { HarvestKit } from '../components/Rewards/HarvestKit';
import type { PlantNeed } from '../utils/plantNeeds';
import { hasSoilFor } from '../utils/soil';
import { useNotification } from '../hooks/useNotification';
import { lazyPart } from '../utils/lazyPage';

// Окна загружаются следом за садом: при входе они не нужны
const PlantInfoModal = lazyPart(() => import('../components/Modals/PlantInfoModal').then((m) => m.PlantInfoModal));
const SeedSelectionModal = lazyPart(() => import('../components/Modals/SeedSelectionModal').then((m) => m.SeedSelectionModal));
const HarvestCelebration = lazyPart(() => import('../components/Garden/HarvestCelebration').then((m) => m.HarvestCelebration));
const HarvestChoice = lazyPart(() => import('../components/Garden/HarvestChoice').then((m) => m.HarvestChoice));
const PantryChoice = lazyPart(() => import('../components/Kitchen/PantryChoice').then((m) => m.PantryChoice));
const EquipmentListModal = lazyPart(() => import('../components/Modals/EquipmentListModal').then((m) => m.EquipmentListModal));
const LeavingModal = lazyPart(() => import('../components/Garden/LeavingModal').then((m) => m.LeavingModal));
const WeatherModal = lazyPart(() => import('../components/Garden/WeatherModal').then((m) => m.WeatherModal));
const LabCard = lazyPart(() => import('../components/Lab/LabCard').then((m) => m.LabCard));

/** Поля под кнопками сверху и под меню снизу, в точках экрана */
const MARGINS = { top: 56, bottom: 92 };
/** Со вторым садом под верхними кнопками стоит переключатель */
const SWITCH_MARGINS = { ...MARGINS, top: 100 };
const LEARNING_MARGINS = { top: 56, bottom: 8 };

export const Garden = () => {
  const { plants, plantSeed, harvest, previewHarvest, getFreePotId, getFreePotIds } = usePlantStore();
  useLearning();
  const { day, selectedEquipment, inventory, profile, pantryChoice, getPantryProblem, mixes, clones, tray, gardenPlaces, gardenNow } = useGameStore();
  const { error, success } = useNotification();
  const { water, feed, flush } = usePlantCare();
  const tutorialStep = useTutorialStep();

  const [selectedPlantId, setSelectedPlantId] = useState<string | null>(null);
  const [showRoots, setShowRoots] = useState(false);
  const [showEquipmentModal, setShowEquipmentModal] = useState(false);
  // Со страницы замесов приходят сразу сажать в выбранную смесь
  const [startMixId] = useState<string | null>((useLocation().state as { mixId?: string } | null)?.mixId ?? null);
  const [showSeedModal, setShowSeedModal] = useState(startMixId !== null);
  const navigate = useNavigate();
  useEffect(() => {
    if (startMixId) navigate('/', { replace: true });
  }, [startMixId, navigate]);
  // Сюда ведёт дело «Приготовьтесь к непогоде»
  const [params, setParams] = useSearchParams();
  const showWeather = params.has('weather');
  const setShowWeather = (isOpen: boolean) => setParams(isOpen ? { weather: '1' } : {}, { replace: true });
  const [isLeaving, setIsLeaving] = useState(false);

  const [harvested, setHarvested] = useState<HarvestResult | null>(null);
  const [coinTarget, setCoinTarget] = useState<DOMRect | null>(null);
  const coinsRef = useRef<HTMLSpanElement>(null);
  const detailsRef = useRef<HTMLDivElement>(null);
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
    const plant = plants.find((p) => p.plantId === plantId);
    // После сбора гадать уже поздно
    if (isUnnamed(plant?.strainId) && !plant?.guessed) {
      setShowRoots(false);
      setSelectedPlantId(plantId);
      success('Сначала назовите сорт: приметы в окне растения');
      return;
    }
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
    else if (need.kind === 'cold') navigate(selectedEquipment.heaterId ? getSettingsLink('heater') : '/shop?category=heaters');
    else setSelectedPlantId(plant.plantId);
  };

  // Монеты уже начислены, но счётчик растёт, только когда они до него долетят
  const pendingCoins = harvested?.coins ?? 0;
  const collectCoins = () => {
    const rect = coinsRef.current?.getBoundingClientRect();
    if (rect && !reducedMotion && pendingCoins > 0) setCoinTarget(rect);
    else setHarvested(null);
  };

  const hasPlants = plants.length > 0;
  const remainingSlots = usePlantStore.getState().getRemainingSlots();
  const hasPot = !!getFreePotId();
  const hasSubstrate = hasSoilFor(getFreePotIds(), mixes, selectedEquipment.substrateId);
  const hasBox = !!selectedEquipment.boxId;

  const canPlant = hasBox && hasPot && hasSubstrate
    && (inventory.some((i) => i.type === 'seed' && i.quantity > 0) || clones.some((c) => c.cuttings > 0) || tray.seeds.length > 0);

  const handlePlantClick = (index: number, isPot = false) => {
    const activePlant = plants[index];
    if (!activePlant) return;
    setShowRoots(isPot);
    setSelectedPlantId(activePlant.plantId);
  };

  const handleCardClick = (plant: PlantState) => {
    setShowRoots(false);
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

  // Новичку нужны кнопки под садом, поэтому при обучении сад ниже
  const isLearning = tutorialStep !== null;

  return (
    <div className="min-h-screen bg-gradient-green pb-28">
      <h1 className="sr-only">Сад</h1>
      {/* Сад выходит за поля страницы и занимает весь экран */}
      <div className={`relative -mt-4 left-1/2 w-screen max-w-md -translate-x-1/2 ${isLearning ? 'h-[52svh] min-h-[380px]' : 'h-[100svh] min-h-[480px]'}`}>
        <GardenScene
          onPlantClick={(index) => handlePlantClick(index)}
          onPotClick={(index) => handlePlantClick(index, true)}
          onGear={(row) => navigate(getSettingsLink(row))}
          onNeed={handleNeed}
          full={isLearning ? LEARNING_MARGINS : gardenPlaces ? SWITCH_MARGINS : MARGINS}
        />
        <div className="pointer-events-none absolute inset-x-3 top-[calc(0.6rem+env(safe-area-inset-top))] flex items-center justify-between">
          <button
            onClick={() => setShowEquipmentModal(true)}
            aria-label="Экипированное оборудование"
            className="tile pointer-events-auto h-10 w-10 shadow-card"
            title="Экипированное оборудование"
          >
            <Icon name="ui.settings" size="md" />
          </button>
          <ProfileLink canHint={!isLearning} />
          <div className="pointer-events-auto flex items-center gap-2">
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
        {gardenPlaces > 0 && !isLearning && (
          <div className="pointer-events-none absolute inset-x-3 top-[calc(3.6rem+env(safe-area-inset-top))] flex justify-center"><GardenSwitch /></div>
        )}
        {!isLearning && (
          <div className="pointer-events-none absolute inset-x-0 bottom-[calc(5.75rem+env(safe-area-inset-bottom))]">
            <SceneActions
              plants={plants}
              canPlant={canPlant && remainingSlots > 0}
              onPlant={() => setShowSeedModal(true)}
              onDown={() => detailsRef.current?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' })}
            />
          </div>
        )}
      </div>

      <div ref={detailsRef} className="max-w-md mx-auto px-4 pt-4 scroll-mt-0">
        {tutorialStep && <TutorialCard step={tutorialStep} />}
        <div className="-mx-4 mb-3 empty:hidden"><HintCard /></div>
        <Suspense fallback={<div className="mb-3 h-20 rounded-xl bg-white shadow-card dark:bg-surface-800" />}><LabCard /></Suspense>
        <HarvestKit />
        <CopperCan plants={plants} />
        <HelpersCard />
        {!tutorialStep && <TodoCard plants={plants} onNeed={handleNeed} />}
        {!tutorialStep && hasPlants && <LeavingButton onClick={() => setIsLeaving(true)} />}

        {/* Список растений */}
        {hasPlants ? (
          <div className="mt-4 space-y-3">
            {plants.map((plant, i) => (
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
          <p className="mt-3 text-center text-sm text-surface-400">Свободных мест нет. Соберите урожай или {gardenNow === 2 ? 'расширьте второй сад и поставьте бокс побольше' : 'купите бокс побольше'}</p>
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
        <Suspense fallback={<WindowLoading />}>
        {selectedPlantId && (
          <PlantInfoModal
            plants={plants}
            initialIndex={plants.findIndex(p => p.plantId === selectedPlantId)}
            showRoots={showRoots}
            onClose={handleCloseModal}
            onHarvest={handleHarvest}
          />
        )}
        {showEquipmentModal && (
          <EquipmentListModal onClose={() => setShowEquipmentModal(false)} />
        )}
        {isLeaving && (
          <LeavingModal
            plants={plants}
            canPlant={canPlant && remainingSlots > 0}
            onNeed={handleNeed}
            onPlant={() => setShowSeedModal(true)}
            onClose={() => setIsLeaving(false)}
          />
        )}
        {showWeather && <WeatherModal onClose={() => setShowWeather(false)} />}
        {showSeedModal && canPlant && remainingSlots > 0 && (
          <SeedSelectionModal
            startMixId={startMixId}
            onSelect={(strainId, soilId, potId, lineId, extra) => {
              console.log('[Garden] Выбран сорт с id:', strainId);
              setShowSeedModal(false);
              const res = plantSeed(day, strainId, soilId, potId, lineId, extra);
              if (!res) error(lineId ? 'Не удалось посадить черенок.' : 'Не удалось посадить. Проверьте наличие семян.');
              else success(lineId ? 'Черенок посажен!' : extra?.rootId ? 'Посажено. Прививка приживётся, пока растёт росток.' : 'Семя посажено!');
            }}
            onClose={() => setShowSeedModal(false)}
          />
        )}
        </Suspense>
      </div>
      <Suspense fallback={<WindowLoading />}>
      {choosingId && <HarvestChoice plantId={choosingId} onChoose={(keep) => collect(choosingId, keep)} onClose={() => setChoosingId(null)} />}
      {pantryId && <PantryChoice plantId={pantryId} onChoose={(keep) => collect(pantryId, keep)} onClose={() => setPantryId(null)} />}
      {harvested && !coinTarget && <HarvestCelebration result={harvested} onClose={collectCoins} />}
      </Suspense>
      {coinTarget && (
        <CoinFlight target={coinTarget} onDone={() => { setCoinTarget(null); setHarvested(null); }} />
      )}
      <TabBar />
    </div>
  );
};