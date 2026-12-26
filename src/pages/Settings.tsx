import { motion } from 'framer-motion';
import { useGameStore } from '../store/gameStore';
import { Card, TabBar, Button, Icon } from '../components/UI';
import { useNotification } from '../hooks/useNotification';
import { useUIStore } from '../store/uiStore';
import type { Section } from '../store/uiStore';
import { useState } from 'react';
import type { Light } from '../types/equipment';
import { getClimateTargets, hasAutoTargets } from '../utils/climateTargets';
import { EQUIPMENT_SHOP } from '../config/equipment';
import { TankSolution } from '../components/Garden/TankSolution';
import { usePlantStore } from '../store/plantStore';
import { getBestLightHours } from '../utils/growthTime';
import { pickFertilizer } from '../utils/feeding';
import { getPpm, getPpmPerMl } from '../utils/nutrition';
import { readMeter } from '../utils/sensors';

export const Settings = () => {
  const {
    selectedEquipment,
    inventory,
    setLightDimLevel,
    setLightSpectrumMode,
    setTimerHours,
    setLightManualOverride,
    setTargetTemperature,
    setTargetHumidity,
    setTargetCo2,
    refillHumidifier,
    refillCo2,
    setExhaustManualSpeed,
    setAutoWaterMode,
    setAutoWaterInterval,
    setAutoWaterThreshold,
    setAutoFertilizerEnabled,
    setAutoFertilizerTargetN,
    setAutoFertilizerTargetP,
    setAutoFertilizerTargetK,
    setCo2Mode,
    setCoolerMode,
    setCoolerTargetTemp,
    setExhaustMode,
    setAutoWaterEnabled,
    setHumidifierMode,
    setUVEnabled,
    setIREnabled,
    setUVIntensity,
    setIRIntensity,
    refillTank,
    addFertilizerToTank,
    setAutoFertilizerByPlan,
    addPHAdjuster,
    setTargetPH,
  } = useGameStore();

  const externalTemperature = useGameStore((state) => state.externalTemperature);
  const tankCapacity = useGameStore((state) => state.selectedEquipment.tankCapacity);
  const tankWater = useGameStore((state) => state.selectedEquipment.tankWater);
  const tankPH = useGameStore((state) => state.selectedEquipment.tankPH);
  const tankTDS = useGameStore((state) => getPpm(state.getSolution().npk));
  const targetPH = useGameStore((state) => state.selectedEquipment.targetPH);
  const phMeterId = useGameStore((state) => state.selectedEquipment.phMeterId);
  const tdsMeterId = useGameStore((state) => state.selectedEquipment.tdsMeterId);
  const autoPHMeterId = useGameStore((state) => state.selectedEquipment.autoPHMeterId);
  const autoTDSMeterId = useGameStore((state) => state.selectedEquipment.autoTDSMeterId);

  const { success, info } = useNotification();

  const { toggleSection, isOpen } = useUIStore();

  const [showFertilizerModal, setShowFertilizerModal] = useState(false);
  const [selectedFertilizerId, setSelectedFertilizerId] = useState<string>('');
  const [fertilizerMl, setFertilizerMl] = useState<number>(10);
  const [showPHModal, setShowPHModal] = useState(false);
  const [phModalType, setPhModalType] = useState<'up' | 'down'>('up');
  const [selectedPHAdjusterId, setSelectedPHAdjusterId] = useState<string>('');
  const [phAmount, setPhAmount] = useState<number>(1);

  const getEquippedItem = (id: string | null) => {
    if (!id) return null;
    return inventory.find((item) => item.id === id);
  };

  // ---- Данные ----
  const lightItem = getEquippedItem(selectedEquipment.lightId);
  const lightData = lightItem?.equipment && 'spectrumType' in lightItem.equipment ? (lightItem.equipment as Light) : null;
  const isLightDimmable = lightData?.dimmable || false;
  const currentDimLevel = selectedEquipment.lightDimLevel ?? 100;
  const currentSpectrum = selectedEquipment.lightSpectrumMode ?? lightData?.spectrumType ?? 'full';

  const timerItem = getEquippedItem(selectedEquipment.timerId);
  const onHour = selectedEquipment.timerOnHour ?? 8;
  const offHour = selectedEquipment.timerOffHour ?? 20;

  const autoWaterItem = getEquippedItem(selectedEquipment.autoWaterId);
  const autoFertilizerItem = getEquippedItem(selectedEquipment.autoFertilizerId);

  const coolerItem = getEquippedItem(selectedEquipment.coolerId);
  const coolerData = coolerItem?.equipment && 'coolingPower' in coolerItem.equipment ? coolerItem.equipment : null;

  const co2Item = getEquippedItem(selectedEquipment.co2GeneratorId);
  const co2Data = co2Item?.equipment && 'co2Boost' in co2Item.equipment ? co2Item.equipment : null;
  const co2Remaining = selectedEquipment.co2Remaining ?? 0;
  const targetCo2 = selectedEquipment.targetCo2 ?? '';

  const climateItem = getEquippedItem(selectedEquipment.climateControllerId);
  const plants = usePlantStore((state) => state.plants);
  const autoTargets = getClimateTargets(selectedEquipment, plants);
  const isAutoClimate = hasAutoTargets(selectedEquipment.climateControllerId);
  const targetTemp = selectedEquipment.targetTemperature ?? '';
  const targetHum = selectedEquipment.targetHumidity ?? '';

  const humidifierItem = getEquippedItem(selectedEquipment.humidifierId);
  const humidifierData = humidifierItem?.equipment && 'capacity' in humidifierItem.equipment ? humidifierItem.equipment : null;
  const maxWater = humidifierData?.capacity || 0;

  const varExhaustItem = getEquippedItem(selectedEquipment.variableExhaustId);
  const manualSpeed = selectedEquipment.exhaustManualSpeed;
  const varExhaustData = varExhaustItem?.equipment && 'minPower' in varExhaustItem.equipment ? varExhaustItem.equipment : null;

  const sensorCo2 = getEquippedItem(selectedEquipment.sensorCo2Id);
  const sensorTemp = getEquippedItem(selectedEquipment.sensorTempId);
  const sensorHumidity = getEquippedItem(selectedEquipment.sensorHumidityId);
  const sensorSubstrate = getEquippedItem(selectedEquipment.sensorSubstrateId);

  const fertilizers = inventory.filter(item => item.type === 'fertilizer' && item.quantity > 0);
  const phAdjusters = inventory.filter(item => item.type === 'phAdjuster' && item.quantity > 0);
  const phMeterItem = getEquippedItem(phMeterId);
  const tdsMeterItem = getEquippedItem(tdsMeterId);
  const autoPHMeterItem = getEquippedItem(autoPHMeterId);
  const autoTDSMeterItem = getEquippedItem(autoTDSMeterId);

  const getPHAdjusterType = (id: string): 'up' | 'down' | null => {
    const found = EQUIPMENT_SHOP.phAdjusters.find(item => item.id === id);
    return found ? found.type : null;
  };

  const hasUpAdjusters = phAdjusters.some(item => getPHAdjusterType(item.id) === 'up');
  const hasDownAdjusters = phAdjusters.some(item => getPHAdjusterType(item.id) === 'down');

  const activePHMeterId = autoPHMeterId || phMeterId;
  const activeTDSMeterId = autoTDSMeterId || tdsMeterId;
  const activePHMeterItem = autoPHMeterItem || phMeterItem;
  const activeTDSMeterItem = autoTDSMeterItem || tdsMeterItem;

  const hasAnySettings = Object.values(selectedEquipment).some(id => id !== null) ||
    fertilizers.length > 0 ||
    phAdjusters.length > 0;

  // ---- Компоненты аккордеона ----
  const SectionHeader = ({ section, icon, label, count }: { section: Section; icon: string; label: string; count?: number }) => (
    <motion.button
      whileTap={{ scale: 0.98 }}
      onClick={() => toggleSection(section)}
      className="w-full flex items-center justify-between p-3 text-left transition"
    >
      <span className="flex items-center gap-3 font-bold text-surface-800 dark:text-surface-100">
        <span className="tile w-12 h-12"><Icon name={icon as any} size="lg" /></span>
        {label}
        {count !== undefined && count > 0 && (
          <span className="text-xs bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 px-2 py-0.5 rounded-full">
            {count}
          </span>
        )}
      </span>
      <motion.span
        animate={{ rotate: isOpen(section) ? 90 : -90 }}
        transition={{ duration: 0.2 }}
      >
        <Icon name="common.back" size="sm" />
      </motion.span>
    </motion.button>
  );

  const SectionContent = ({ section, children }: { section: Section; children: React.ReactNode }) => {
    const isOpenSection = isOpen(section);
    return (
      <motion.div
        initial={false}
        animate={{
          maxHeight: isOpenSection ? 1000 : 0,
          opacity: isOpenSection ? 1 : 0,
        }}
        transition={{
          maxHeight: { type: 'spring', stiffness: 300, damping: 30, duration: 0.3 },
          opacity: { duration: 0.25 },
        }}
        style={{ overflow: 'hidden' }}
      >
        <div className="p-3 bg-white dark:bg-surface-800 rounded-b-lg border border-surface-200 dark:border-surface-700 border-t-0">
          {children}
        </div>
      </motion.div>
    );
  };

  const bestLightHours = [...new Set(plants.map(getBestLightHours))].sort((a, b) => b - a);
  const byPlan = selectedEquipment.autoFertilizerByPlan ?? true;
  const chosenFertilizer = EQUIPMENT_SHOP.fertilizers.find((f) => f.id === selectedFertilizerId);
  // До 20 мл на литр: этого хватит и на передозировку
  const maxFertilizerMl = Math.max(1, Math.min(fertilizers.find((f) => f.id === selectedFertilizerId)?.quantity ?? 1, Math.round((tankWater ?? 5) * 20)));
  const addedPpm = chosenFertilizer && tankWater ? getPpmPerMl(chosenFertilizer, tankWater) : null;
  const dosePreview = addedPpm && `Добавит ${Math.round(addedPpm.n * fertilizerMl)} азота, ${Math.round(addedPpm.p * fertilizerMl)} фосфора и ${Math.round(addedPpm.k * fertilizerMl)} калия (ppm)`;

  // Обработчики для модалок
  const handleAddFertilizer = () => {
    if (!selectedFertilizerId) {
      info('Выберите удобрение');
      return;
    }
    const fertilizer = fertilizers.find(f => f.id === selectedFertilizerId);
    if (!fertilizer) {
      info('Удобрение не найдено');
      return;
    }
    if (fertilizer.quantity < fertilizerMl) {
      info(`Недостаточно удобрений. Доступно: ${fertilizer.quantity} мл`);
      return;
    }
    addFertilizerToTank(selectedFertilizerId, fertilizerMl);
    success(`Добавлено ${fertilizerMl} мл удобрений`);
    setShowFertilizerModal(false);
    setSelectedFertilizerId('');
    setFertilizerMl(10);
  };

  const handleAddPHAdjuster = () => {
    if (!selectedPHAdjusterId) {
      info('Выберите PH-регулятор');
      return;
    }
    const adjuster = phAdjusters.find(f => f.id === selectedPHAdjusterId);
    if (!adjuster) {
      info('Регулятор не найден');
      return;
    }
    if (adjuster.quantity < phAmount) {
      info(`Недостаточно ${adjuster.name}. Доступно: ${adjuster.quantity} мл`);
      return;
    }
    addPHAdjuster(selectedPHAdjusterId, phAmount);
    success(`Добавлено ${phAmount} мл ${adjuster.name}`);
    setShowPHModal(false);
    setSelectedPHAdjusterId('');
    setPhAmount(1);
  };

  const openPHModal = (type: 'up' | 'down') => {
    setPhModalType(type);
    const available = phAdjusters.filter(item => getPHAdjusterType(item.id) === type);
    if (available.length > 0) {
      setSelectedPHAdjusterId(available[0].id);
    } else {
      setSelectedPHAdjusterId('');
    }
    setPhAmount(1);
    setShowPHModal(true);
  };

  return (
    <div className="min-h-screen bg-gradient-green pb-28">
      <div className="max-w-md mx-auto px-4 py-6">
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-2 mb-4"
        >
          <Icon name="ui.settings" size="lg" />
          <h1 className="page-title">Настройки</h1>
        </motion.div>

        {!hasAnySettings ? (
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-surface-500 text-center mt-8"
          >
            Нет экипированного оборудования с настройками.
            <br />
            Купите и экипируйте устройства в магазине и инвентаре.
          </motion.p>
        ) : (
          <motion.div
            className="space-y-2"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3 }}
          >
            {/* ЛАМПА */}
            {lightItem && lightData && (
              <div id="section-light">
                <Card className="!p-0 overflow-hidden">
                  <SectionHeader section="light" icon="equipment.light" label={lightItem.name} />
                  <SectionContent section="light">
                    {isLightDimmable && (
                      <div className="mb-3">
                        <label className="text-sm text-surface-600 dark:text-surface-300">Диммер: {currentDimLevel}%</label>
                        <input
                          type="range"
                          min="0"
                          max="100"
                          value={currentDimLevel}
                          onChange={(e) => setLightDimLevel(Number(e.target.value))}
                          className="w-full mt-1 accent-primary-500"
                        />
                      </div>
                    )}
                    {lightData.spectrumModes && lightData.spectrumModes.length > 1 && (
                      <div className="mb-3">
                        <label className="text-sm text-surface-600 dark:text-surface-300">Спектр:</label>
                        <div className="flex gap-2 mt-1 flex-wrap">
                          {lightData.spectrumModes.map((mode: string) => (
                            <Button
                              key={mode}
                              size="sm"
                              variant={currentSpectrum === mode ? 'primary' : 'outline'}
                              onClick={() => setLightSpectrumMode(mode as any)}
                            >
                              {mode === 'veg' ? 'Вегетация' : mode === 'flower' ? 'Цветение' : 'Полный'}
                            </Button>
                          ))}
                        </div>
                      </div>
                    )}
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant={selectedEquipment.lightManualOverride === 'on' ? 'primary' : 'outline'}
                        onClick={() => setLightManualOverride('on')}
                      >
                        Вкл
                      </Button>
                      <Button
                        size="sm"
                        variant={selectedEquipment.lightManualOverride === 'off' ? 'danger' : 'outline'}
                        onClick={() => setLightManualOverride('off')}
                      >
                        Выкл
                      </Button>
                      <Button
                        size="sm"
                        variant={selectedEquipment.lightManualOverride === null ? 'primary' : 'outline'}
                        onClick={() => setLightManualOverride(null)}
                      >
                        Авто
                      </Button>
                    </div>
                    <div className="mt-3 border-t border-surface-200 dark:border-surface-700 pt-3">
                      {lightData.hasUV && (
                        <div className="mb-3">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-medium text-surface-800 dark:text-surface-100">УФ-спектр</span>
                            <Button
                              size="sm"
                              variant={selectedEquipment.uvEnabled ? 'primary' : 'outline'}
                              onClick={() => setUVEnabled(!selectedEquipment.uvEnabled)}
                            >
                              {selectedEquipment.uvEnabled ? 'Вкл' : 'Выкл'}
                            </Button>
                          </div>
                          {selectedEquipment.uvEnabled && (
                            <div className="mt-2">
                              <label className="text-sm text-surface-600">
                                Интенсивность UV: {selectedEquipment.uvIntensity}%
                              </label>
                              <input
                                type="range"
                                min="0"
                                max={lightData.uvIntensity || 100}
                                value={selectedEquipment.uvIntensity}
                                onChange={(e) => setUVIntensity(Number(e.target.value))}
                                className="w-full mt-1 accent-primary-500"
                              />
                              <p className="text-xs text-surface-400 mt-1">
                                Повышает качество урожая, но при длительном воздействии (больше 18 ч в день) снижает здоровье.
                              </p>
                            </div>
                          )}
                        </div>
                      )}
                      {lightData.hasIR && (
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-medium text-surface-800 dark:text-surface-100">ИК-спектр</span>
                            <Button
                              size="sm"
                              variant={selectedEquipment.irEnabled ? 'primary' : 'outline'}
                              onClick={() => setIREnabled(!selectedEquipment.irEnabled)}
                            >
                              {selectedEquipment.irEnabled ? 'Вкл' : 'Выкл'}
                            </Button>
                          </div>
                          {selectedEquipment.irEnabled && (
                            <div className="mt-2">
                              <label className="text-sm text-surface-600">
                                Интенсивность IR: {selectedEquipment.irIntensity}%
                              </label>
                              <input
                                type="range"
                                min="0"
                                max={lightData.irIntensity || 100}
                                value={selectedEquipment.irIntensity}
                                onChange={(e) => setIRIntensity(Number(e.target.value))}
                                className="w-full mt-1 accent-primary-500"
                              />
                              <p className="text-xs text-surface-400 mt-1">
                                Повышает урожайность, но увеличивает тепловыделение.
                              </p>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </SectionContent>
                </Card>
              </div>
            )}

            {/* ТАЙМЕР */}
            {timerItem && (
              <Card className="!p-0 overflow-hidden">
                <SectionHeader section="timer" icon="equipment.timer" label={timerItem.name} />
                <SectionContent section="timer">
                  <div className="flex gap-4 items-end">
                    <div>
                      <label className="text-sm text-surface-600 dark:text-surface-300">Вкл (ч)</label>
                      <input
                        type="number"
                        min="0"
                        max="23"
                        value={onHour}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          if (val >= 0 && val <= 23) setTimerHours(val, offHour);
                        }}
                        className="w-16 px-2 py-1 border rounded bg-white dark:bg-surface-700 text-surface-800 dark:text-surface-100"
                      />
                    </div>
                    <div>
                      <label className="text-sm text-surface-600 dark:text-surface-300">Выкл (ч)</label>
                      <input
                        type="number"
                        min="0"
                        max="23"
                        value={offHour}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          if (val >= 0 && val <= 23) setTimerHours(onHour, val);
                        }}
                        className="w-16 px-2 py-1 border rounded bg-white dark:bg-surface-700 text-surface-800 dark:text-surface-100"
                      />
                    </div>
                  </div>
                  <p className="text-xs text-surface-400 mt-1">
                    День: {String(onHour).padStart(2, '0')}:00 – {String(offHour).padStart(2, '0')}:00
                    <br />
                    Длительность: {offHour > onHour ? offHour - onHour : offHour - onHour + 24} ч
                    {bestLightHours.length > 0 && `. Вашим растениям лучше всего ${bestLightHours.join(' или ')} ч: с лампой они растут на 5% быстрее`}
                  </p>
                </SectionContent>
              </Card>
            )}

            {/* КЛИМАТ-КОНТРОЛЬ */}
            {climateItem && (
              <Card className="!p-0 overflow-hidden">
                <SectionHeader section="climate" icon="equipment.climate" label={climateItem.name} />
                <SectionContent section="climate">
                  {isAutoClimate && (
                    <p className="mb-3 rounded-xl bg-primary-50 dark:bg-primary-900/30 p-2 text-sm text-primary-800 dark:text-primary-200">
                      {autoTargets.isAuto
                        ? `Подобрано под ваши растения: ${autoTargets.temperature} °C, влажность ${autoTargets.humidity}%, CO₂ ${autoTargets.co2} ppm. Значения ниже понадобятся, когда сад пуст.`
                        : 'Когда в саду появятся растения, контроллер сам подберёт для них климат.'}
                    </p>
                  )}
                  <div className="mb-3">
                    <label className="text-sm text-surface-600 dark:text-surface-300">Целевая температура (°C)</label>
                    <input
                      type="number"
                      step="0.5"
                      min="10"
                      max="40"
                      value={targetTemp}
                      onChange={(e) => {
                        const val = e.target.value ? Number(e.target.value) : null;
                        setTargetTemperature(val);
                      }}
                      className="w-20 px-2 py-1 border rounded ml-2 bg-white dark:bg-surface-700 text-surface-800 dark:text-surface-100"
                      placeholder="–"
                    />
                  </div>
                  <div className="mb-3">
                    <label className="text-sm text-surface-600 dark:text-surface-300">Целевая влажность (%)</label>
                    <input
                      type="number"
                      step="1"
                      min="0"
                      max="100"
                      value={targetHum}
                      onChange={(e) => {
                        const val = e.target.value ? Number(e.target.value) : null;
                        setTargetHumidity(val);
                      }}
                      className="w-20 px-2 py-1 border rounded ml-2 bg-white dark:bg-surface-700 text-surface-800 dark:text-surface-100"
                      placeholder="–"
                    />
                  </div>
                  <div className="text-xs space-y-1 border-t border-surface-200 dark:border-surface-700 pt-2">
                    <div className="flex items-center gap-2">
                      <span>Датчик температуры:</span>
                      {selectedEquipment.sensorTempId ? (
                        <span className="text-success font-medium">установлен</span>
                      ) : (
                        <span className="text-danger font-medium">не установлен</span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <span>Датчик влажности:</span>
                      {selectedEquipment.sensorHumidityId ? (
                        <span className="text-success font-medium">установлен</span>
                      ) : (
                        <span className="text-danger font-medium">не установлен</span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <span>Датчик CO₂:</span>
                      {selectedEquipment.sensorCo2Id ? (
                        <span className="text-success font-medium">установлен</span>
                      ) : (
                        <span className="text-surface-400 font-medium">не требуется</span>
                      )}
                    </div>
                  </div>
                </SectionContent>
              </Card>
            )}

            {/* УВЛАЖНИТЕЛЬ */}
            {humidifierItem && humidifierData && (
              <Card className="!p-0 overflow-hidden">
                <SectionHeader section="humidifier" icon="equipment.humidifier" label={humidifierItem.name} />
                <SectionContent section="humidifier">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-sm text-surface-600 dark:text-surface-300">
                      Вода: {(selectedEquipment.humidifierWater ?? 0).toFixed(1)} / {maxWater} л
                    </span>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        refillHumidifier();
                        success('Увлажнитель заправлен');
                      }}
                      disabled={(selectedEquipment.humidifierWater ?? 0) >= maxWater}
                    >
                      Долить
                    </Button>
                  </div>
                  <div className="meter w-full h-2 mb-3">
                    <div
                      className="bg-primary-500 transition-all"
                      style={{ width: `${Math.min(100, ((selectedEquipment.humidifierWater ?? 0) / maxWater) * 100)}%` }}
                    />
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant={selectedEquipment.humidifierMode === 'on' ? 'primary' : 'outline'}
                      onClick={() => setHumidifierMode('on')}
                    >
                      Вкл
                    </Button>
                    <Button
                      size="sm"
                      variant={selectedEquipment.humidifierMode === 'off' ? 'danger' : 'outline'}
                      onClick={() => setHumidifierMode('off')}
                    >
                      Выкл
                    </Button>
                    <Button
                      size="sm"
                      variant={selectedEquipment.humidifierMode === 'auto' ? 'primary' : 'outline'}
                      onClick={() => setHumidifierMode('auto')}
                    >
                      Авто
                    </Button>
                  </div>
                </SectionContent>
              </Card>
            )}

            {/* РЕГУЛИРУЕМАЯ ВЫТЯЖКА */}
            {varExhaustItem && varExhaustData && (
              <Card className="!p-0 overflow-hidden">
                <SectionHeader section="exhaust" icon="equipment.ventilation" label={varExhaustItem.name} />
                <SectionContent section="exhaust">
                  <div className="mb-3">
                    <label className="text-sm text-surface-600 dark:text-surface-300">
                      Ручная скорость: {manualSpeed !== null ? `${manualSpeed}%` : 'Авто'}
                    </label>
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={manualSpeed ?? 0}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        if (val === 0) {
                          setExhaustManualSpeed(null);
                        } else {
                          setExhaustManualSpeed(val);
                        }
                      }}
                      className="w-full mt-1 accent-primary-500"
                    />
                    <div className="flex justify-between text-xs text-surface-400 mt-1">
                      <span>0 (Авто)</span>
                      <span>100%</span>
                    </div>
                  </div>
                  <div className="flex gap-2 mb-2">
                    <Button
                      size="sm"
                      variant={selectedEquipment.exhaustMode === 'on' ? 'primary' : 'outline'}
                      onClick={() => setExhaustMode('on')}
                    >
                      Вкл
                    </Button>
                    <Button
                      size="sm"
                      variant={selectedEquipment.exhaustMode === 'off' ? 'danger' : 'outline'}
                      onClick={() => setExhaustMode('off')}
                    >
                      Выкл
                    </Button>
                    <Button
                      size="sm"
                      variant={selectedEquipment.exhaustMode === 'auto' ? 'primary' : 'outline'}
                      onClick={() => setExhaustMode('auto')}
                    >
                      Авто
                    </Button>
                  </div>
                  <p className="text-xs text-surface-400">
                    Мощность: {manualSpeed !== null
                      ? `${Math.round(varExhaustData.minPower + (varExhaustData.maxPower - varExhaustData.minPower) * (manualSpeed / 100))} м³/ч`
                      : 'Управляется климат-контролем'}
                  </p>
                </SectionContent>
              </Card>
            )}

            {/* АВТОМАТИЗАЦИЯ */}
            {(autoWaterItem || autoFertilizerItem) && (
              <Card className="!p-0 overflow-hidden">
                <SectionHeader section="automation" icon="equipment.automation" label="Автоматизация" />
                <SectionContent section="automation">
                  {autoWaterItem && (
                    <div className="mb-3 border-b border-surface-200 dark:border-surface-700 pb-3">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-sm font-medium text-surface-800 dark:text-surface-100">{autoWaterItem.name}</span>
                        <Button
                          size="sm"
                          variant={selectedEquipment.autoWaterEnabled ? 'primary' : 'outline'}
                          onClick={() => setAutoWaterEnabled(!selectedEquipment.autoWaterEnabled)}
                          className="text-xs"
                        >
                          {selectedEquipment.autoWaterEnabled ? 'Вкл' : 'Выкл'}
                        </Button>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant={selectedEquipment.autoWaterMode === 'timer' ? 'primary' : 'outline'}
                          onClick={() => setAutoWaterMode('timer')}
                        >
                          Таймер
                        </Button>
                        <Button
                          size="sm"
                          variant={selectedEquipment.autoWaterMode === 'sensor' ? 'primary' : 'outline'}
                          onClick={() => setAutoWaterMode('sensor')}
                          disabled={!selectedEquipment.sensorSubstrateId}
                        >
                          Датчик
                        </Button>
                      </div>
                      {!selectedEquipment.sensorSubstrateId && selectedEquipment.autoWaterMode === 'sensor' && (
                        <p className="text-xs text-danger mt-1">Требуется датчик влажности субстрата</p>
                      )}
                      {selectedEquipment.autoWaterMode === 'timer' && (
                        <div className="mt-2">
                          <label className="text-sm text-surface-600 dark:text-surface-300">Интервал (сек):</label>
                          <input
                            type="number"
                            min="60"
                            step="60"
                            value={selectedEquipment.autoWaterInterval}
                            onChange={(e) => setAutoWaterInterval(Number(e.target.value))}
                            className="w-20 px-2 py-1 border rounded ml-2 bg-white dark:bg-surface-700"
                          />
                        </div>
                      )}
                      {selectedEquipment.autoWaterMode === 'sensor' && (
                        <div className="mt-2">
                          <label className="text-sm text-surface-600 dark:text-surface-300">Порог влажности (%):</label>
                          <input
                            type="number"
                            min="10"
                            max="90"
                            step="5"
                            value={selectedEquipment.autoWaterThreshold}
                            onChange={(e) => setAutoWaterThreshold(Number(e.target.value))}
                            className="w-20 px-2 py-1 border rounded ml-2 bg-white dark:bg-surface-700"
                          />
                        </div>
                      )}
                    </div>
                  )}
                  {autoFertilizerItem && (
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-sm font-medium text-surface-800 dark:text-surface-100">{autoFertilizerItem.name}</span>
                        <Button
                          size="sm"
                          variant={selectedEquipment.autoFertilizerEnabled ? 'primary' : 'outline'}
                          onClick={() => setAutoFertilizerEnabled(!selectedEquipment.autoFertilizerEnabled)}
                          className="text-xs"
                        >
                          {selectedEquipment.autoFertilizerEnabled ? 'Вкл' : 'Выкл'}
                        </Button>
                      </div>
                      <div className="flex flex-wrap gap-2 mb-2">
                        <button type="button" aria-pressed={byPlan} className={`chip ${byPlan ? 'chip-active' : ''}`} onClick={() => setAutoFertilizerByPlan(true)}>По норме растений</button>
                        <button type="button" aria-pressed={!byPlan} className={`chip ${byPlan ? '' : 'chip-active'}`} onClick={() => setAutoFertilizerByPlan(false)}>Свои числа</button>
                      </div>
                      <p className="text-xs text-surface-500 dark:text-surface-400 mb-2">
                        {byPlan ? 'Дозатор сам выбирает удобрение и крепость для каждой стадии.' : 'Сколько ppm каждого элемента держать в баке.'}
                        {!autoTDSMeterId && ' Без TDS-датчика он немного недоливает.'}
                        {!autoPHMeterId && targetPH == null && ' За pH следит, только если есть pH-датчик или задана цель.'}
                      </p>
                      {!byPlan && <div className="grid grid-cols-3 gap-2">
                        {['N', 'P', 'K'].map((el, idx) => (
                          <div key={el}>
                            <label className="text-xs text-surface-600 dark:text-surface-300">{el}</label>
                            <input
                              type="number"
                              min="0"
                              max="400"
                              step="5"
                              value={[selectedEquipment.autoFertilizerTargetN, selectedEquipment.autoFertilizerTargetP, selectedEquipment.autoFertilizerTargetK][idx] ?? 50}
                              onChange={(e) => {
                                const val = Number(e.target.value);
                                if (idx === 0) setAutoFertilizerTargetN(val);
                                else if (idx === 1) setAutoFertilizerTargetP(val);
                                else setAutoFertilizerTargetK(val);
                              }}
                              className="w-full px-2 py-1 border rounded text-sm bg-white dark:bg-surface-700"
                            />
                          </div>
                        ))}
                      </div>}
                    </div>
                  )}
                </SectionContent>
              </Card>
            )}

            {/* КОНДИЦИОНЕР */}
            {coolerItem && coolerData && (
              <Card className="!p-0 overflow-hidden">
                <SectionHeader section="cooler" icon="equipment.cooler" label={coolerItem.name} />
                <SectionContent section="cooler">
                  <div className="mb-3">
                    <label className="text-sm text-surface-600 dark:text-surface-300">
                      Целевая температура в комнате (°C)
                    </label>
                    <div className="flex items-center gap-2 mt-1">
                      <input
                        type="number"
                        step="0.5"
                        min="10"
                        max="40"
                        value={selectedEquipment.coolerTargetTemp ?? ''}
                        onChange={(e) => {
                          const val = e.target.value ? Number(e.target.value) : null;
                          setCoolerTargetTemp(val);
                        }}
                        className="w-20 px-2 py-1 border rounded bg-white dark:bg-surface-700 text-surface-800 dark:text-surface-100"
                        placeholder="25"
                      />
                      <span className="text-xs text-surface-400">°C</span>
                    </div>
                    <p className="text-xs text-surface-400 mt-1">
                      {coolerData.heats ? 'Сплит-система держит эту температуру: охлаждает в жару и греет в холод.' : 'Кондиционер будет охлаждать комнату до этой температуры.'}
                      {autoTargets.isAuto && ` Сейчас её задаёт климат-контроль: ${autoTargets.temperature} °C.`}
                      <br />
                      Текущая температура снаружи: {externalTemperature?.toFixed(1) ?? '--'}°C
                    </p>
                  </div>
                  <p className="text-sm text-surface-600 dark:text-surface-300">
                    Охлаждение: {coolerData.coolingPower} ед.
                  </p>
                  <div className="flex gap-2 mt-2">
                    <Button
                      size="sm"
                      variant={selectedEquipment.coolerMode === 'on' ? 'primary' : 'outline'}
                      onClick={() => setCoolerMode('on')}
                    >
                      Вкл
                    </Button>
                    <Button
                      size="sm"
                      variant={selectedEquipment.coolerMode === 'off' ? 'danger' : 'outline'}
                      onClick={() => setCoolerMode('off')}
                    >
                      Выкл
                    </Button>
                  </div>
                </SectionContent>
              </Card>
            )}

            {/* CO₂-ГЕНЕРАТОР */}
            {co2Item && co2Data && (
              <Card className="!p-0 overflow-hidden">
                <SectionHeader section="co2" icon="equipment.co2" label={co2Item.name} />
                <SectionContent section="co2">
                  <p className="text-sm text-surface-600 dark:text-surface-300">
                    +{co2Data.co2Boost} ppm
                    <br />
                    Остаток: {co2Remaining > 0 ? `${Math.round(co2Remaining)} ч` : 'пусто'}
                  </p>
                  <Button
                    size="sm"
                    variant="secondary"
                    className="mt-2"
                    onClick={() => {
                      refillCo2();
                      success('CO₂ заправлен');
                    }}
                    disabled={co2Remaining > 0}
                  >
                    Заправить (50 <Icon name="common.coins" size="sm" />)
                  </Button>
                  <div className="mt-3">
                    <label className="text-sm text-surface-600 dark:text-surface-300">Целевой CO₂ (ppm)</label>
                    <input
                      type="number"
                      step="50"
                      min="300"
                      max="1500"
                      value={targetCo2}
                      onChange={(e) => {
                        const val = e.target.value ? Number(e.target.value) : null;
                        setTargetCo2(val);
                      }}
                      className="w-24 px-2 py-1 border rounded ml-2 bg-white dark:bg-surface-700"
                      placeholder="–"
                    />
                  </div>
                  <div className="flex gap-2 mt-2">
                    <Button
                      size="sm"
                      variant={selectedEquipment.co2Mode === 'on' ? 'primary' : 'outline'}
                      onClick={() => setCo2Mode('on')}
                    >
                      Вкл
                    </Button>
                    <Button
                      size="sm"
                      variant={selectedEquipment.co2Mode === 'off' ? 'danger' : 'outline'}
                      onClick={() => setCo2Mode('off')}
                    >
                      Выкл
                    </Button>
                    <Button
                      size="sm"
                      variant={selectedEquipment.co2Mode === 'auto' ? 'primary' : 'outline'}
                      onClick={() => setCo2Mode('auto')}
                    >
                      Авто
                    </Button>
                  </div>
                </SectionContent>
              </Card>
            )}

            {/* БАК И ПОЛИВ (с отображением NPK) */}
            <Card className="!p-0 overflow-hidden">
              <SectionHeader section="tank" icon="status.water" label="Бак и полив" />
              <SectionContent section="tank">
                <div className="space-y-3">
                  {/* Вода */}
                  <div className="flex justify-between text-sm">
                    <span className="text-surface-600">Ёмкость бака:</span>
                    <span className="font-medium text-surface-800 dark:text-surface-100">{tankCapacity ?? 5} л</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-surface-600">Воды в баке:</span>
                    <span className="font-medium text-surface-800 dark:text-surface-100">{(tankWater ?? 0).toFixed(1)} л</span>
                  </div>
                  <div className="meter w-full h-2 mb-2">
                    <div
                      className="bg-blue-500 transition-all"
                      style={{ width: `${Math.min(100, ((tankWater ?? 0) / (tankCapacity ?? 5)) * 100)}%` }}
                    />
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      refillTank();
                      success('Бак наполнен водой');
                    }}
                    disabled={(tankWater ?? 0) >= (tankCapacity ?? 5)}
                  >
                    <Icon name="action.water" size="sm" /> Наполнить
                  </Button>
                  <p className="text-xs text-surface-400 mt-1">
                    {(tankWater ?? 0) >= (tankCapacity ?? 5)
                      ? 'Бак полон'
                      : `Не хватает ${((tankCapacity ?? 5) - (tankWater ?? 0)).toFixed(1)} л до полного`}
                  </p>

                  <TankSolution onAdd={() => { setSelectedFertilizerId(pickFertilizer(fertilizers, plants[0]?.stage ?? '')?.config.id ?? ''); setShowFertilizerModal(true); }} />

                  {/* pH и TDS */}
                  <div className="border-t border-surface-200 dark:border-surface-700 pt-3 mt-3">
                    <div className="flex justify-between text-sm">
                      <span className="text-surface-600">pH раствора:</span>
                      <span className="font-medium text-surface-800 dark:text-surface-100">
                        {activePHMeterId ? readMeter(tankPH ?? 7.0, activePHMeterId).toFixed(2) : 'не измерено'}
                        {activePHMeterId && targetPH != null && ` (цель: ${targetPH.toFixed(1)})`}
                      </span>
                    </div>
                    {activePHMeterItem && (
                      <div className="text-xs text-surface-400 text-right -mt-1">
                        Источник: {activePHMeterItem.name}
                      </div>
                    )}
                    <div className="flex justify-between text-sm mt-1">
                      <span className="text-surface-600">TDS раствора:</span>
                      <span className="font-medium text-surface-800 dark:text-surface-100">
                        {activeTDSMeterId ? `${Math.round(readMeter(tankTDS ?? 0, activeTDSMeterId))} ppm` : 'не измерено'}
                      </span>
                    </div>
                    {activeTDSMeterItem && (
                      <div className="text-xs text-surface-400 text-right -mt-1">
                        Источник: {activeTDSMeterItem.name}
                      </div>
                    )}

                    <div className="flex flex-wrap gap-2 mt-2">
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => openPHModal('up')}
                        disabled={!hasUpAdjusters}
                      >
                        PH+ (повысить)
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => openPHModal('down')}
                        disabled={!hasDownAdjusters}
                      >
                        PH- (понизить)
                      </Button>
                      {!hasUpAdjusters && !hasDownAdjusters && (
                        <span className="text-xs text-surface-400">Нет PH-регуляторов</span>
                      )}
                    </div>

                    <div className="mt-2">
                      <p className="text-sm font-medium text-surface-700">Целевой pH (для автодозатора)</p>
                      <div className="flex items-center gap-2 mt-1">
                        <input
                          type="number"
                          step="0.1"
                          min="0"
                          max="14"
                          value={targetPH ?? ''}
                          onChange={(e) => {
                            const val = e.target.value ? Number(e.target.value) : null;
                            setTargetPH(val);
                          }}
                          className="w-20 px-2 py-1 border rounded bg-white dark:bg-surface-700"
                          placeholder="6.2"
                        />
                        <span className="text-xs text-surface-400">{autoPHMeterId ? '(пусто – держит 6,2)' : '(пусто – не следит)'}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </SectionContent>
            </Card>

            {/* ДАТЧИКИ */}
            {(sensorCo2 || sensorTemp || sensorHumidity || sensorSubstrate || phMeterItem || tdsMeterItem || autoPHMeterItem || autoTDSMeterItem) && (
              <Card className="!p-0 overflow-hidden">
                <SectionHeader section="sensors" icon="equipment.sensor" label="Датчики" count={[sensorCo2, sensorTemp, sensorHumidity, sensorSubstrate, phMeterItem, tdsMeterItem, autoPHMeterItem, autoTDSMeterItem].filter(Boolean).length} />
                <SectionContent section="sensors">
                  {sensorCo2 && <div className="flex items-center gap-2 text-sm"><Icon name="equipment.sensor" size="sm" /> {sensorCo2.name} <span className="text-success text-xs">активен</span></div>}
                  {sensorTemp && <div className="flex items-center gap-2 text-sm"><Icon name="equipment.sensor" size="sm" /> {sensorTemp.name} <span className="text-success text-xs">активен</span></div>}
                  {sensorHumidity && <div className="flex items-center gap-2 text-sm"><Icon name="equipment.sensor" size="sm" /> {sensorHumidity.name} <span className="text-success text-xs">активен</span></div>}
                  {sensorSubstrate && <div className="flex items-center gap-2 text-sm"><Icon name="equipment.sensor" size="sm" /> {sensorSubstrate.name} <span className="text-success text-xs">активен</span></div>}
                  {phMeterItem && <div className="flex items-center gap-2 text-sm"><Icon name="equipment.sensor" size="sm" /> {phMeterItem.name} <span className="text-success text-xs">активен (ручной)</span></div>}
                  {tdsMeterItem && <div className="flex items-center gap-2 text-sm"><Icon name="equipment.sensor" size="sm" /> {tdsMeterItem.name} <span className="text-success text-xs">активен (ручной)</span></div>}
                  {autoPHMeterItem && <div className="flex items-center gap-2 text-sm"><Icon name="equipment.sensor" size="sm" /> {autoPHMeterItem.name} <span className="text-success text-xs">активен (автодозатор)</span></div>}
                  {autoTDSMeterItem && <div className="flex items-center gap-2 text-sm"><Icon name="equipment.sensor" size="sm" /> {autoTDSMeterItem.name} <span className="text-success text-xs">активен (автодозатор)</span></div>}
                </SectionContent>
              </Card>
            )}
          </motion.div>
        )}
      </div>

      {/* Модалка добавления удобрений */}
      {showFertilizerModal && (
        <div className="fixed inset-0 bg-surface-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-surface-800 text-surface-800 dark:text-surface-100 rounded-xl max-w-sm w-full p-4">
            <h3 className="text-lg font-bold mb-3">Добавить удобрение</h3>
            <div className="space-y-3">
              <div>
                <label className="text-sm text-surface-600">Выберите удобрение</label>
                <select
                  value={selectedFertilizerId}
                  onChange={(e) => setSelectedFertilizerId(e.target.value)}
                  className="w-full px-3 py-2 border border-surface-300 dark:border-surface-600 rounded bg-white dark:bg-surface-700"
                >
                  <option value="">-- Выберите --</option>
                  {fertilizers.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name} (доступно: {f.quantity} мл)
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-sm text-surface-600">Количество (мл): {fertilizerMl}</label>
                <input
                  type="range"
                  min="1"
                  max={maxFertilizerMl}
                  step="1"
                  value={fertilizerMl}
                  onChange={(e) => setFertilizerMl(Number(e.target.value))}
                  className="w-full mt-1 accent-primary-500"
                />
                {dosePreview && <p className="text-xs text-surface-500 dark:text-surface-400 mt-1">{dosePreview}</p>}
              </div>
              <div className="flex gap-2 mt-4">
                <Button variant="primary" className="flex-1" onClick={handleAddFertilizer}>Добавить</Button>
                <Button variant="outline" className="flex-1" onClick={() => setShowFertilizerModal(false)}>Отмена</Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Модалка добавления PH-регулятора */}
      {showPHModal && (
        <div className="fixed inset-0 bg-surface-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-surface-800 text-surface-800 dark:text-surface-100 rounded-xl max-w-sm w-full p-4">
            <h3 className="text-lg font-bold mb-3">
              {phModalType === 'up' ? 'PH+ (повышение)' : 'PH- (понижение)'}
            </h3>
            <div className="space-y-3">
              <div>
                <label className="text-sm text-surface-600">Выберите регулятор</label>
                <select
                  value={selectedPHAdjusterId}
                  onChange={(e) => setSelectedPHAdjusterId(e.target.value)}
                  className="w-full px-3 py-2 border border-surface-300 dark:border-surface-600 rounded bg-white dark:bg-surface-700"
                >
                  {phAdjusters
                    .filter(item => getPHAdjusterType(item.id) === phModalType)
                    .map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name} (доступно: {item.quantity} мл)
                      </option>
                    ))}
                </select>
                {phAdjusters.filter(item => getPHAdjusterType(item.id) === phModalType).length === 0 && (
                  <p className="text-xs text-danger mt-1">Нет доступных регуляторов этого типа</p>
                )}
              </div>
              <div>
                <label className="text-sm text-surface-600">Количество (мл): {phAmount}</label>
                <input
                  type="range"
                  min="1"
                  max={selectedPHAdjusterId ? phAdjusters.find(f => f.id === selectedPHAdjusterId)?.quantity || 1 : 1}
                  step="1"
                  value={phAmount}
                  onChange={(e) => setPhAmount(Number(e.target.value))}
                  className="w-full mt-1 accent-primary-500"
                />
                <p className="text-xs text-surface-400 mt-1">
                  Каждый мл изменяет pH на {(((EQUIPMENT_SHOP.phAdjusters.find(p => p.id === selectedPHAdjusterId)?.strength ?? 0.1) * 5) / Math.max(0.5, tankWater ?? 5)).toFixed(2)}. Лучший pH – от 5,5 до 6,8.
                </p>
              </div>
              <div className="flex gap-2 mt-4">
                <Button
                  variant="primary"
                  className="flex-1"
                  onClick={handleAddPHAdjuster}
                  disabled={!selectedPHAdjusterId}
                >
                  Добавить
                </Button>
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => setShowPHModal(false)}
                >
                  Отмена
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      <TabBar />
    </div>
  );
};
//версия без ошибок