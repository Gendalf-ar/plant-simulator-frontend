import { m as motion } from 'framer-motion';
import { useGameStore } from '../store/gameStore';
import { Card, TabBar, Button, Icon, Select } from '../components/UI';
import { useNotification } from '../hooks/useNotification';
import { useSettingsRow } from '../hooks/useSettingsRow';
import { GearKits } from '../components/Equipment/GearKits';
import { NumberStepper } from '../components/UI/NumberStepper';
import { SensorList } from '../components/UI/SensorList';
import { SectionContent, SectionHeader } from '../components/UI/SettingsSection';
import { Slider } from '../components/UI/Slider';
import { useState } from 'react';
import type { Light } from '../types/equipment';
import { getFilterEffect } from '../utils/airFilter';
import { getControlled, getHumidifierNote } from '../utils/climateAdvice';
import { getClimateTargets, hasAutoTargets } from '../utils/climateTargets';
import { isGreenhouse } from '../utils/place';
import { EQUIPMENT_SHOP } from '../config/equipment';
import { TankSolution } from '../components/Garden/TankSolution';
import { GasNote } from '../components/Garden/GasNote';
import { usePlantStore } from '../store/plantStore';
import { getBestLightHours } from '../utils/growthTime';
import { pickFertilizer } from '../utils/feeding';
import { getPpm, getPpmPerMl } from '../utils/nutrition';
import { readMeter } from '../utils/sensors';

export const Settings = () => {
  const kitCount = useGameStore((s) => s.gearKits.length);
  useSettingsRow();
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
    setHeaterMode,
    setHeaterTargetTemp,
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
  const streetTemperature = useGameStore((state) => state.baseExternalTemperature);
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

  const heaterItem = getEquippedItem(selectedEquipment.heaterId);
  const heaterMode = selectedEquipment.heaterMode ?? 'on';
  const inGreenhouse = isGreenhouse(selectedEquipment.boxId);
  const aroundText = `${inGreenhouse ? 'На улице' : 'В комнате'} сейчас ${(inGreenhouse ? streetTemperature : externalTemperature)?.toFixed(1) ?? '--'}°C`;

  const co2Item = getEquippedItem(selectedEquipment.co2GeneratorId);
  const co2Data = co2Item?.equipment && 'co2Boost' in co2Item.equipment ? co2Item.equipment : null;
  const co2Remaining = selectedEquipment.co2Remaining ?? 0;

  const climateItem = getEquippedItem(selectedEquipment.climateControllerId);
  const plants = usePlantStore((state) => state.plants);
  const autoTargets = getClimateTargets(selectedEquipment, plants);
  const isAutoClimate = hasAutoTargets(selectedEquipment.climateControllerId);

  const humidifierItem = getEquippedItem(selectedEquipment.humidifierId);
  const humidifierData = humidifierItem?.equipment && 'capacity' in humidifierItem.equipment ? humidifierItem.equipment : null;
  const maxWater = humidifierData?.capacity || 0;

  const varExhaustItem = getEquippedItem(selectedEquipment.variableExhaustId);
  const manualSpeed = selectedEquipment.exhaustManualSpeed;
  const exhaustMode = selectedEquipment.exhaustMode ?? 'auto';
  const varExhaustData = varExhaustItem?.equipment && 'minPower' in varExhaustItem.equipment ? varExhaustItem.equipment : null;

  const exhaustItem = getEquippedItem(selectedEquipment.exhaustId);
  const fanItem = getEquippedItem(selectedEquipment.fanId);
  const filterItem = getEquippedItem(selectedEquipment.filterId);
  const air = getFilterEffect(selectedEquipment);

  const fertilizers = inventory.filter(item => item.type === 'fertilizer' && item.quantity > 0);
  const phAdjusters = inventory.filter(item => item.type === 'phAdjuster' && item.quantity > 0);
  const phMeterItem = getEquippedItem(phMeterId);
  const tdsMeterItem = getEquippedItem(tdsMeterId);
  const autoPHMeterItem = getEquippedItem(autoPHMeterId);
  const autoTDSMeterItem = getEquippedItem(autoTDSMeterId);
  const { sensorTempId, sensorHumidityId, sensorCo2Id, sensorSubstrateId } = selectedEquipment;
  const sensorCount = [sensorTempId, sensorHumidityId, sensorCo2Id, sensorSubstrateId, phMeterId, tdsMeterId, autoPHMeterId, autoTDSMeterId].filter(Boolean).length;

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
            <Card className="!p-0 overflow-hidden">
              <SectionHeader section="kits" icon="equipment.box" label="Наборы оборудования" count={kitCount} />
              <SectionContent section="kits"><GearKits hasTitle={false} /></SectionContent>
            </Card>

            {/* ЛАМПА */}
            {lightItem && lightData && (
              <div>
                <div id="section-light" className="scroll-mt-4 rounded-2xl">
                <Card className="!p-0 overflow-hidden">
                  <SectionHeader section="light" icon="equipment.light" label={lightItem.name} />
                  <SectionContent section="light">
                    {isLightDimmable && (
                      <div className="mb-3">
                        <Slider label="Диммер" text={`${currentDimLevel}%`} value={currentDimLevel} min={0} max={100} step={5} onChange={setLightDimLevel} />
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
                              <Slider label="Интенсивность УФ" text={`${selectedEquipment.uvIntensity}%`} value={selectedEquipment.uvIntensity} min={0} max={lightData.uvIntensity || 100} step={5} onChange={setUVIntensity} />
                              <p className="text-xs text-surface-400 mt-1">
                                Урожай ценится дороже, до +5%. Но если лампа горит больше 18 ч в день, ультрафиолет вредит растению.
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
                              <Slider label="Интенсивность ИК" text={`${selectedEquipment.irIntensity}%`} value={selectedEquipment.irIntensity} min={0} max={lightData.irIntensity || 100} step={5} onChange={setIRIntensity} />
                              <p className="text-xs text-surface-400 mt-1">
                                Урожай ценится дороже, до +10%. Но лампа сильнее греет бокс.
                              </p>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </SectionContent>
                </Card>
                </div>
              </div>
            )}

            {/* ТАЙМЕР */}
            {timerItem && (
              <div id="section-timer" className="scroll-mt-4 rounded-2xl">
              <Card className="!p-0 overflow-hidden">
                <SectionHeader section="timer" icon="equipment.timer" label={timerItem.name} />
                <SectionContent section="timer">
                  <div className="space-y-2">
                    <NumberStepper label="Включить" unit="ч" value={onHour} min={0} max={23} step={1} loop onChange={(hour) => setTimerHours(Math.round(hour), offHour)} />
                    <NumberStepper label="Выключить" unit="ч" value={offHour} min={0} max={23} step={1} loop onChange={(hour) => setTimerHours(onHour, Math.round(hour))} />
                  </div>
                  <p className="text-xs text-surface-400 mt-1">
                    День: {String(onHour).padStart(2, '0')}:00 – {String(offHour).padStart(2, '0')}:00
                    <br />
                    Длительность: {offHour > onHour ? offHour - onHour : offHour - onHour + 24} ч
                    {bestLightHours.length > 0 && `. Вашим растениям лучше всего ${bestLightHours.join(' или ')} ч: с лампой они растут на 5% быстрее`}
                  </p>
                </SectionContent>
              </Card>
              </div>
            )}

            {/* КЛИМАТ-КОНТРОЛЬ */}
            {climateItem && (
              <div id="section-climate" className="scroll-mt-4 rounded-2xl">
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
                    <NumberStepper label="Температура" unit="°C" value={selectedEquipment.targetTemperature} min={10} max={40} step={0.5} start={24} onChange={setTargetTemperature} onClear={() => setTargetTemperature(null)} />
                  </div>
                  <div className="mb-3">
                    <NumberStepper label="Влажность" unit="%" value={selectedEquipment.targetHumidity} min={0} max={100} step={1} start={60} onChange={setTargetHumidity} onClear={() => setTargetHumidity(null)} />
                  </div>
                  {!autoTargets.isAuto && (autoTargets.temperature === null || autoTargets.humidity === null) && (
                    <p className="mb-3 rounded-xl bg-amber-100 p-2 text-sm text-amber-900 dark:bg-amber-900/40 dark:text-amber-100">
                      Задайте температуру и влажность, иначе контроллеру нечего держать.
                    </p>
                  )}
                  <ul className="space-y-1.5 border-t border-surface-200 dark:border-surface-700 pt-3 text-sm">
                    {getControlled(selectedEquipment).map(({ label, state, text }) => (
                      <li key={label} className="flex items-center justify-between gap-3">
                        <span className="text-surface-700 dark:text-surface-200">{label}</span>
                        <span className={`text-right font-bold ${{ on: 'text-green-700 dark:text-green-400', missing: 'text-red-700 dark:text-red-400', off: 'text-surface-500 dark:text-surface-300' }[state]}`}>{text}</span>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-2 text-xs text-surface-500 dark:text-surface-300">
                    Климат-контроль сам не греет и не охлаждает: он управляет этими приборами. Греют обогреватель, лампа и сплит-система.
                  </p>
                </SectionContent>
              </Card>
              </div>
            )}

            {/* УВЛАЖНИТЕЛЬ */}
            {humidifierItem && humidifierData && (
              <div id="section-humidifier" className="scroll-mt-4 rounded-2xl">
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
                  <p className="mt-2 text-xs text-surface-500 dark:text-surface-300">{getHumidifierNote(selectedEquipment, autoTargets.humidity)}</p>
                </SectionContent>
              </Card>
              </div>
            )}

            {/* РЕГУЛИРУЕМАЯ ВЫТЯЖКА */}
            {varExhaustItem && varExhaustData && (
              <div id="section-exhaust" className="scroll-mt-4 rounded-2xl">
              <Card className="!p-0 overflow-hidden">
                <SectionHeader section="exhaust" icon="equipment.ventilation" label={varExhaustItem.name} />
                <SectionContent section="exhaust">
                  <div className="mb-3">
                    <Slider label="Ручная скорость" text={exhaustMode === 'on' ? `${manualSpeed ?? 100}%` : exhaustMode === 'off' ? 'Выключена' : 'Авто'} value={exhaustMode === 'on' ? manualSpeed ?? 100 : 0} min={0} max={100} step={5} onChange={(value) => setExhaustManualSpeed(value || null)} />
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
                    {exhaustMode === 'off' && 'Не работает.'}
                    {exhaustMode === 'on' && `Мощность: ${Math.round(varExhaustData.minPower + (varExhaustData.maxPower - varExhaustData.minPower) * ((manualSpeed ?? 100) / 100))} м³/ч.`}
                    {exhaustMode === 'auto' && (selectedEquipment.climateControllerId && sensorTempId
                      ? 'Скорость выбирает климат-контроль. Когда воздух и так сухой или прохладный, вытяжка отдыхает.'
                      : 'Работает на самой тихой скорости. Чтобы она сама прибавлялась в жару и сырость, нужны климат-контроль и датчики температуры и влажности.')}
                  </p>
                </SectionContent>
              </Card>
              </div>
            )}

            {/* ВЕНТИЛЯЦИЯ БЕЗ НАСТРОЕК */}
            {(exhaustItem || fanItem) && (
              <div id="section-ventilation" className="scroll-mt-4 rounded-2xl">
              <Card>
                <div className="flex items-center gap-2">
                  <Icon name="equipment.ventilation" size="md" />
                  <span className="font-semibold text-surface-800 dark:text-surface-100">Вентиляция</span>
                </div>
                {exhaustItem && <p className="text-sm text-surface-600 dark:text-surface-300 mt-2"><b>{exhaustItem.name}</b> выводит лишнее тепло и влагу.</p>}
                {fanItem && <p className="text-sm text-surface-600 dark:text-surface-300 mt-2"><b>{fanItem.name}</b> гоняет воздух между листьями и бережёт их от грибка.</p>}
                <p className="text-xs text-surface-500 dark:text-surface-400 mt-1">Работает всегда, настраивать ничего не нужно.</p>
              </Card>
              </div>
            )}

            {/* УГОЛЬНЫЙ ФИЛЬТР */}
            {filterItem && (
              <div id="section-filter" className="scroll-mt-4 rounded-2xl">
              <Card>
                <div className="flex items-center gap-2">
                  <Icon name="equipment.filter" size="md" />
                  <span className="font-semibold text-surface-800 dark:text-surface-100">{filterItem.name}</span>
                </div>
                <p className="text-sm text-surface-600 dark:text-surface-300 mt-2">
                  {air.share === 0 && 'Пока не работает: поставьте или включите вытяжку, чтобы через фильтр пошёл воздух.'}
                  {air.share === 1 && `Очищает весь воздух: ${Math.round(air.airflow)} м³/ч. Бонус полный.`}
                  {air.share > 0 && air.share < 1 && `Вытяжки гонят ${Math.round(air.airflow)} м³/ч, фильтр не успевает. Работает ${Math.round(air.share * 100)}% бонуса. Поставьте фильтр мощнее или убавьте скорость вытяжки.`}
                </p>
                {air.share > 0 && (
                  <p className="text-xs text-surface-500 dark:text-surface-400 mt-1">
                    Сейчас: рост +{((air.growthMultiplier - 1) * 100).toLocaleString('ru-RU', { maximumFractionDigits: 1 })}%, здоровье +{Math.round(air.healthBonus)}, качество урожая +{Math.round(air.quality)}%
                  </p>
                )}
              </Card>
              </div>
            )}

            {/* АВТОМАТИЗАЦИЯ */}
            {(autoWaterItem || autoFertilizerItem) && (
              <div id="section-automation" className="scroll-mt-4 rounded-2xl">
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
                          <NumberStepper label="Проверять каждые" unit="мин" value={selectedEquipment.autoWaterInterval / 60} min={1} max={240} step={1} onChange={(minutes) => setAutoWaterInterval(Math.round(minutes * 60))} />
                        </div>
                      )}
                      {selectedEquipment.autoWaterMode === 'sensor' && (
                        <div className="mt-2">
                          <NumberStepper label="Поливать, если влажность ниже" unit="%" value={selectedEquipment.autoWaterThreshold} min={10} max={90} step={5} onChange={setAutoWaterThreshold} />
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
                        {byPlan ? 'Дозатор сам добавляет удобрение, разбавляет крепкий раствор и правит pH.' : 'Сколько ppm каждого элемента держать в баке.'}
                        {!autoTDSMeterId && ' Без TDS-датчика он немного недоливает.'}
                        {!autoPHMeterId && targetPH == null && ' За pH следит, только если есть pH-датчик или задана цель.'}
                      </p>
                      {!byPlan && (
                        <div className="space-y-2">
                          <NumberStepper label="Азот (N)" unit="ppm" value={selectedEquipment.autoFertilizerTargetN ?? 50} min={0} max={400} step={5} onChange={setAutoFertilizerTargetN} />
                          <NumberStepper label="Фосфор (P)" unit="ppm" value={selectedEquipment.autoFertilizerTargetP ?? 50} min={0} max={400} step={5} onChange={setAutoFertilizerTargetP} />
                          <NumberStepper label="Калий (K)" unit="ppm" value={selectedEquipment.autoFertilizerTargetK ?? 50} min={0} max={400} step={5} onChange={setAutoFertilizerTargetK} />
                        </div>
                      )}
                    </div>
                  )}
                </SectionContent>
              </Card>
              </div>
            )}

            {/* КОНДИЦИОНЕР */}
            {coolerItem && coolerData && (
              <div id="section-cooler" className="scroll-mt-4 rounded-2xl">
              <Card className="!p-0 overflow-hidden">
                <SectionHeader section="cooler" icon="equipment.cooler" label={coolerItem.name} />
                <SectionContent section="cooler">
                  <div className="mb-3">
                    <NumberStepper label={inGreenhouse ? 'Температура в теплице' : 'Температура в комнате'} unit="°C" value={selectedEquipment.coolerTargetTemp ?? null} min={10} max={40} step={0.5} start={25} onChange={setCoolerTargetTemp} onClear={() => setCoolerTargetTemp(null)} />
                    <p className="text-xs text-surface-400 mt-1">
                      {coolerData.heats ? 'Сплит-система держит эту температуру: охлаждает в жару и греет в холод.' : 'Кондиционер охлаждает до этой температуры, но не греет.'}
                      {climateItem && autoTargets.temperature !== null && ` Сейчас её задаёт климат-контроль: ${autoTargets.temperature} °C.`}
                      <br />
                      {aroundText}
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
              </div>
            )}

            {/* ОБОГРЕВАТЕЛЬ */}
            {heaterItem && (
              <div id="section-heater" className="scroll-mt-4 rounded-2xl">
              <Card className="!p-0 overflow-hidden">
                <SectionHeader section="heater" icon="equipment.heater" label={heaterItem.name} />
                <SectionContent section="heater">
                  <NumberStepper label="Греть до" unit="°C" value={selectedEquipment.heaterTargetTemp ?? null} min={10} max={40} step={0.5} start={24} onChange={setHeaterTargetTemp} onClear={() => setHeaterTargetTemp(null)} />
                  <p className="mt-1 text-xs text-surface-500 dark:text-surface-300">
                    {climateItem && autoTargets.temperature !== null
                      ? `Температуру задаёт климат-контроль: ${autoTargets.temperature} °C.`
                      : `Включается сам, когда холоднее ${selectedEquipment.heaterTargetTemp ?? 24} °C.`} {aroundText}.
                    {inGreenhouse && ' Вытяжка уносит тепло: на зиму её лучше убавить.'}
                  </p>
                  <div className="mt-2 flex gap-2">
                    <Button size="sm" variant={heaterMode === 'on' ? 'primary' : 'outline'} onClick={() => setHeaterMode('on')}>Вкл</Button>
                    <Button size="sm" variant={heaterMode === 'off' ? 'danger' : 'outline'} onClick={() => setHeaterMode('off')}>Выкл</Button>
                  </div>
                </SectionContent>
              </Card>
              </div>
            )}

            {/* CO₂-ГЕНЕРАТОР */}
            {co2Item && co2Data && (
              <div id="section-co2" className="scroll-mt-4 rounded-2xl">
              <Card className="!p-0 overflow-hidden">
                <SectionHeader section="co2" icon="equipment.co2" label={co2Item.name} />
                <SectionContent section="co2">
                  <p className="text-sm text-surface-600 dark:text-surface-300">
                    Газ набирается постепенно, а вентиляция часть уносит.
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
                    <NumberStepper label="Уровень CO₂" unit="ppm" value={selectedEquipment.targetCo2} min={300} max={1500} step={50} start={800} onChange={setTargetCo2} onClear={() => setTargetCo2(null)} />
                    <GasNote target={autoTargets.co2} />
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
              </div>
            )}

            {/* БАК И ПОЛИВ (с отображением NPK) */}
            <div id="section-tank" className="scroll-mt-4 rounded-2xl">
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
                      <NumberStepper label="Целевой pH для автодозатора" value={targetPH ?? null} min={0} max={14} step={0.1} start={6.2} onChange={setTargetPH} onClear={() => setTargetPH(null)} />
                      <p className="text-xs text-surface-500 dark:text-surface-400 mt-1">{autoPHMeterId ? 'Если не задан, держит 6,2' : 'Если не задан, за pH не следит'}</p>
                    </div>
                  </div>
                </div>
              </SectionContent>
            </Card>
            </div>

            {/* ДАТЧИКИ */}
            {sensorCount > 0 && (
              <div id="section-sensors" className="scroll-mt-4 rounded-2xl">
              <Card className="!p-0 overflow-hidden">
                <SectionHeader section="sensors" icon="equipment.sensor" label="Датчики" count={sensorCount} />
                <SectionContent section="sensors"><SensorList /></SectionContent>
              </Card>
              </div>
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
                <p className="text-sm text-surface-600 dark:text-surface-300">Выберите удобрение</p>
                <Select label="Удобрение" value={selectedFertilizerId} options={fertilizers.map((f) => ({ value: f.id, label: `${f.name}, ${f.quantity} мл` }))} onChange={setSelectedFertilizerId} />
              </div>
              <div>
                <Slider label="Количество" text={`${fertilizerMl} мл`} value={fertilizerMl} min={1} max={maxFertilizerMl} step={1} onChange={setFertilizerMl} />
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
                <p className="text-sm text-surface-600 dark:text-surface-300">Выберите регулятор</p>
                <Select label="Регулятор" value={selectedPHAdjusterId} onChange={setSelectedPHAdjusterId}
                  options={phAdjusters.filter((item) => getPHAdjusterType(item.id) === phModalType).map((item) => ({ value: item.id, label: `${item.name}, ${item.quantity} мл` }))} />
                {phAdjusters.filter(item => getPHAdjusterType(item.id) === phModalType).length === 0 && (
                  <p className="text-xs text-danger mt-1">Нет доступных регуляторов этого типа</p>
                )}
              </div>
              <div>
                <Slider label="Количество" text={`${phAmount} мл`} value={phAmount} min={1} max={phAdjusters.find((f) => f.id === selectedPHAdjusterId)?.quantity || 1} step={1} onChange={setPhAmount} />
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