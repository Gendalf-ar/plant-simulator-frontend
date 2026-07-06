// src/pages/Settings.tsx

import { motion } from 'framer-motion';
import { useGameStore } from '../store/gameStore';
import { usePlantStore } from '../store/plantStore';
import { Card, TabBar, Button, Icon } from '../components/UI';
import { useNotification } from '../hooks/useNotification';
import { useUIStore } from '../store/uiStore';
import type { Section } from '../store/uiStore';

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
    setCoolerTargetTemp,      // ✅ добавлен
    setExhaustMode,
    setAutoWaterEnabled,
    setHumidifierMode,
    // ✅ UV/IR методы
    setUVEnabled,
    setIREnabled,
    setUVIntensity,
    setIRIntensity,
  } = useGameStore();

  // ✅ Получаем внешнюю температуру из стора (не из selectedEquipment)
  const externalTemperature = useGameStore((state) => state.externalTemperature);

  const { plants, updateHumidifierWater } = usePlantStore();
  const plant = plants.length > 0 ? plants[0] : null;
  const { success } = useNotification();

  const { openSettingsSections, toggleSection } = useUIStore();

  const getEquippedItem = (id: string | null) => {
    if (!id) return null;
    return inventory.find((item) => item.id === id && item.type === 'equipment');
  };

  // ---- Данные ----
  const lightItem = getEquippedItem(selectedEquipment.lightId);
  const lightData = lightItem?.equipment && 'tier' in lightItem.equipment ? lightItem.equipment : null;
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
  const targetTemp = selectedEquipment.targetTemperature ?? '';
  const targetHum = selectedEquipment.targetHumidity ?? '';

  const humidifierItem = getEquippedItem(selectedEquipment.humidifierId);
  const humidifierData = humidifierItem?.equipment && 'capacity' in humidifierItem.equipment ? humidifierItem.equipment : null;
  const currentWater = plant?.humidifierWater ?? 0;
  const maxWater = humidifierData?.capacity || 0;

  const varExhaustItem = getEquippedItem(selectedEquipment.variableExhaustId);
  const manualSpeed = selectedEquipment.exhaustManualSpeed;
  const varExhaustData = varExhaustItem?.equipment && 'minPower' in varExhaustItem.equipment ? varExhaustItem.equipment : null;

  const sensorCo2 = getEquippedItem(selectedEquipment.sensorCo2Id);
  const sensorTemp = getEquippedItem(selectedEquipment.sensorTempId);
  const sensorHumidity = getEquippedItem(selectedEquipment.sensorHumidityId);
  const sensorSubstrate = getEquippedItem(selectedEquipment.sensorSubstrateId);

  const hasAnySettings =
    lightItem ||
    timerItem ||
    autoWaterItem ||
    autoFertilizerItem ||
    coolerItem ||
    co2Item ||
    climateItem ||
    humidifierItem ||
    varExhaustItem ||
    sensorCo2 ||
    sensorTemp ||
    sensorHumidity ||
    sensorSubstrate;

  // ---- Компоненты аккордеона ----
  const SectionHeader = ({ section, icon, label, count }: { section: Section; icon: string; label: string; count?: number }) => (
    <motion.button
      whileTap={{ scale: 0.98 }}
      onClick={() => toggleSection(section)}
      className="w-full flex items-center justify-between p-3 bg-surface-50 dark:bg-surface-700 rounded-lg hover:bg-surface-100 dark:hover:bg-surface-600 transition"
    >
      <span className="flex items-center gap-2 font-medium text-surface-700 dark:text-surface-200">
        <Icon name={icon as any} size="md" />
        {label}
        {count !== undefined && count > 0 && (
          <span className="text-xs bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 px-2 py-0.5 rounded-full">
            {count}
          </span>
        )}
      </span>
      <motion.span
        animate={{ rotate: openSettingsSections.has(section) ? 90 : 0 }}
        transition={{ duration: 0.2 }}
      >
        <Icon name="common.back" size="sm" />
      </motion.span>
    </motion.button>
  );

  const SectionContent = ({ section, children }: { section: Section; children: React.ReactNode }) => {
    const isOpen = openSettingsSections.has(section);

    return (
      <motion.div
        initial={false}
        animate={{
          maxHeight: isOpen ? 1000 : 0,
          opacity: isOpen ? 1 : 0,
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

  return (
    <div className="min-h-screen bg-gradient-green pb-20">
      <div className="max-w-md mx-auto px-4 py-6">
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-2 mb-4"
        >
          <Icon name="ui.settings" size="lg" />
          <h1 className="text-2xl font-bold text-primary-700">Настройки</h1>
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
                <Card className="p-0 overflow-hidden">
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
                          {lightData.spectrumModes.map((mode) => (
                            <Button
                              key={mode}
                              size="sm"
                              variant={currentSpectrum === mode ? 'primary' : 'outline'}
                              onClick={() => setLightSpectrumMode(mode)}
                            >
                              {mode === 'veg' ? '🌱 Вегетация' : mode === 'flower' ? '🌸 Цветение' : '🌞 Полный'}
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
                        💡 Вкл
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
                        ⏳ Авто
                      </Button>
                    </div>

                    {/* ✅ UV/IR блок */}
                    <div className="mt-3 border-t border-surface-200 pt-3">
                      {/* UV */}
                      {lightData.hasUV && (
                        <div className="mb-3">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-medium">☀️ УФ-спектр</span>
                            <Button
                              size="sm"
                              variant={selectedEquipment.uvEnabled ? 'primary' : 'outline'}
                              onClick={() => setUVEnabled(!selectedEquipment.uvEnabled)}
                            >
                              {selectedEquipment.uvEnabled ? '✅ Вкл' : '❌ Выкл'}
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
                                Повышает качество урожая, но при длительном воздействии (&gt;8 ч/день) снижает здоровье.
                              </p>
                            </div>
                          )}
                        </div>
                      )}

                      {/* IR */}
                      {lightData.hasIR && (
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-medium">🔥 ИК-спектр</span>
                            <Button
                              size="sm"
                              variant={selectedEquipment.irEnabled ? 'primary' : 'outline'}
                              onClick={() => setIREnabled(!selectedEquipment.irEnabled)}
                            >
                              {selectedEquipment.irEnabled ? '✅ Вкл' : '❌ Выкл'}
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
                    {/* конец UV/IR блока */}

                  </SectionContent>
                </Card>
              </div>
            )}

            {/* ТАЙМЕР */}
            {timerItem && (
              <Card className="p-0 overflow-hidden">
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
                  </p>
                </SectionContent>
              </Card>
            )}

            {/* КЛИМАТ-КОНТРОЛЬ */}
            {climateItem && (
              <Card className="p-0 overflow-hidden">
                <SectionHeader section="climate" icon="equipment.climate" label={climateItem.name} />
                <SectionContent section="climate">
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
                      <span>🌡️ Датчик температуры:</span>
                      {selectedEquipment.sensorTempId ? (
                        <span className="text-success font-medium">✅ установлен</span>
                      ) : (
                        <span className="text-danger font-medium">❌ не установлен</span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <span>💧 Датчик влажности:</span>
                      {selectedEquipment.sensorHumidityId ? (
                        <span className="text-success font-medium">✅ установлен</span>
                      ) : (
                        <span className="text-danger font-medium">❌ не установлен</span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <span>🌬️ Датчик CO₂:</span>
                      {selectedEquipment.sensorCo2Id ? (
                        <span className="text-success font-medium">✅ установлен</span>
                      ) : (
                        <span className="text-surface-400 font-medium">⏳ не требуется</span>
                      )}
                    </div>
                  </div>
                </SectionContent>
              </Card>
            )}

            {/* УВЛАЖНИТЕЛЬ */}
            {humidifierItem && humidifierData && (
              <Card className="p-0 overflow-hidden">
                <SectionHeader section="humidifier" icon="equipment.humidifier" label={humidifierItem.name} />
                <SectionContent section="humidifier">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-sm text-surface-600 dark:text-surface-300">Вода: {currentWater.toFixed(1)} / {maxWater} л</span>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        refillHumidifier();
                        updateHumidifierWater(maxWater);
                        success('💧 Увлажнитель заправлен');
                      }}
                      disabled={currentWater >= maxWater}
                    >
                      Долить
                    </Button>
                  </div>
                  <div className="w-full bg-surface-200 dark:bg-surface-700 rounded-full h-2 mb-3">
                    <div
                      className="bg-primary-500 h-2 rounded-full transition-all"
                      style={{ width: `${(currentWater / maxWater) * 100}%` }}
                    />
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant={selectedEquipment.humidifierMode === 'on' ? 'primary' : 'outline'}
                      onClick={() => setHumidifierMode('on')}
                    >
                      💨 Вкл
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
                      ⏳ Авто
                    </Button>
                  </div>
                </SectionContent>
              </Card>
            )}

            {/* РЕГУЛИРУЕМАЯ ВЫТЯЖКА */}
            {varExhaustItem && varExhaustData && (
              <Card className="p-0 overflow-hidden">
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
                      💨 Вкл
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
                      ⏳ Авто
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
              <Card className="p-0 overflow-hidden">
                <SectionHeader section="automation" icon="equipment.automation" label="Автоматизация" />
                <SectionContent section="automation">
                  {autoWaterItem && (
                    <div className="mb-3 border-b border-surface-200 dark:border-surface-700 pb-3">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-sm font-medium">💧 {autoWaterItem.name}</span>
                        <Button
                          size="sm"
                          variant={selectedEquipment.autoWaterEnabled ? 'primary' : 'outline'}
                          onClick={() => setAutoWaterEnabled(!selectedEquipment.autoWaterEnabled)}
                          className="text-xs"
                        >
                          {selectedEquipment.autoWaterEnabled ? '✅ Вкл' : '❌ Выкл'}
                        </Button>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant={selectedEquipment.autoWaterMode === 'timer' ? 'primary' : 'outline'}
                          onClick={() => setAutoWaterMode('timer')}
                        >
                          ⏱️ Таймер
                        </Button>
                        <Button
                          size="sm"
                          variant={selectedEquipment.autoWaterMode === 'sensor' ? 'primary' : 'outline'}
                          onClick={() => setAutoWaterMode('sensor')}
                          disabled={!selectedEquipment.sensorSubstrateId}
                        >
                          📊 Датчик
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
                        <span className="text-sm font-medium">🧪 {autoFertilizerItem.name}</span>
                        <Button
                          size="sm"
                          variant={selectedEquipment.autoFertilizerEnabled ? 'primary' : 'outline'}
                          onClick={() => setAutoFertilizerEnabled(!selectedEquipment.autoFertilizerEnabled)}
                          className="text-xs"
                        >
                          {selectedEquipment.autoFertilizerEnabled ? '✅ Вкл' : '❌ Выкл'}
                        </Button>
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        {['N', 'P', 'K'].map((el, idx) => (
                          <div key={el}>
                            <label className="text-xs text-surface-600 dark:text-surface-300">{el}</label>
                            <input
                              type="number"
                              min="0"
                              max="100"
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
                      </div>
                    </div>
                  )}
                </SectionContent>
              </Card>
            )}

            {/* КОНДИЦИОНЕР - ОБНОВЛЁННЫЙ БЛОК */}
            {coolerItem && coolerData && (
              <Card className="p-0 overflow-hidden">
                <SectionHeader section="cooler" icon="equipment.cooler" label={coolerItem.name} />
                <SectionContent section="cooler">
                  {/* Добавляем настройку целевой температуры */}
                  <div className="mb-3">
                    <label className="text-sm text-surface-600 dark:text-surface-300">
                      🌡️ Целевая температура в комнате (°C)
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
                      Кондиционер будет охлаждать комнату до этой температуры.
                      <br />
                      Текущая температура снаружи: {externalTemperature?.toFixed(1) ?? '--'}°C
                    </p>
                  </div>

                  <p className="text-sm text-surface-600 dark:text-surface-300">
                    ❄️ Охлаждение: {coolerData.coolingPower} ед.
                  </p>
                  <div className="flex gap-2 mt-2">
                    <Button
                      size="sm"
                      variant={selectedEquipment.coolerMode === 'on' ? 'primary' : 'outline'}
                      onClick={() => setCoolerMode('on')}
                    >
                      ❄️ Вкл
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
              <Card className="p-0 overflow-hidden">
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
                      success('🌬️ CO₂ заправлен');
                    }}
                    disabled={co2Remaining > 0}
                  >
                    Заправить (50💰)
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
                      🌬️ Вкл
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
                      ⏳ Авто
                    </Button>
                  </div>
                </SectionContent>
              </Card>
            )}

            {/* ДАТЧИКИ */}
            {(sensorCo2 || sensorTemp || sensorHumidity || sensorSubstrate) && (
              <Card className="p-0 overflow-hidden">
                <SectionHeader section="sensors" icon="equipment.sensor" label="Датчики" count={[sensorCo2, sensorTemp, sensorHumidity, sensorSubstrate].filter(Boolean).length} />
                <SectionContent section="sensors">
                  {sensorCo2 && (
                    <div className="flex items-center gap-2 text-sm">
                      <Icon name="equipment.sensor" size="sm" /> {sensorCo2.name}
                      <span className="text-success text-xs">активен</span>
                    </div>
                  )}
                  {sensorTemp && (
                    <div className="flex items-center gap-2 text-sm">
                      <Icon name="equipment.sensor" size="sm" /> {sensorTemp.name}
                      <span className="text-success text-xs">активен</span>
                    </div>
                  )}
                  {sensorHumidity && (
                    <div className="flex items-center gap-2 text-sm">
                      <Icon name="equipment.sensor" size="sm" /> {sensorHumidity.name}
                      <span className="text-success text-xs">активен</span>
                    </div>
                  )}
                  {sensorSubstrate && (
                    <div className="flex items-center gap-2 text-sm">
                      <Icon name="equipment.sensor" size="sm" /> {sensorSubstrate.name}
                      <span className="text-success text-xs">активен</span>
                    </div>
                  )}
                </SectionContent>
              </Card>
            )}
          </motion.div>
        )}
      </div>
      <TabBar />
    </div>
  );
};