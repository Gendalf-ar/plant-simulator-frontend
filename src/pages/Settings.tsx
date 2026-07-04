// src/pages/Settings.tsx

import { useGameStore } from '../store/gameStore';
import { usePlantStore } from '../store/plantStore';
import { Card, TabBar, Button } from '../components/UI';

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
    setExhaustMode,
    setAutoWaterEnabled,
    setHumidifierMode,
  } = useGameStore();

  // ✅ Берём массив растений
  const { plants, updateHumidifierWater } = usePlantStore();
  const plant = plants.length > 0 ? plants[0] : null;

  const getEquippedItem = (id: string | null) => {
    if (!id) return null;
    return inventory.find((item) => item.id === id && item.type === 'equipment');
  };

  // Лампа
  const lightItem = getEquippedItem(selectedEquipment.lightId);
  const lightData = lightItem?.equipment && 'tier' in lightItem.equipment ? lightItem.equipment : null;
  const isLightDimmable = lightData?.dimmable || false;
  const currentDimLevel = selectedEquipment.lightDimLevel ?? 100;
  const currentSpectrum = selectedEquipment.lightSpectrumMode ?? lightData?.spectrumType ?? 'full';

  // Таймер
  const timerItem = getEquippedItem(selectedEquipment.timerId);
  const onHour = selectedEquipment.timerOnHour ?? 8;
  const offHour = selectedEquipment.timerOffHour ?? 20;

  // Автоматизация
  const autoWaterItem = getEquippedItem(selectedEquipment.autoWaterId);
  const autoFertilizerItem = getEquippedItem(selectedEquipment.autoFertilizerId);

  // Кондиционер
  const coolerItem = getEquippedItem(selectedEquipment.coolerId);
  const coolerData = coolerItem?.equipment && 'coolingPower' in coolerItem.equipment ? coolerItem.equipment : null;

  // CO₂
  const co2Item = getEquippedItem(selectedEquipment.co2GeneratorId);
  const co2Data = co2Item?.equipment && 'co2Boost' in co2Item.equipment ? co2Item.equipment : null;
  const co2Remaining = selectedEquipment.co2Remaining ?? 0;
  const targetCo2 = selectedEquipment.targetCo2 ?? '';

  // Климат-контроль
  const climateItem = getEquippedItem(selectedEquipment.climateControllerId);
  const targetTemp = selectedEquipment.targetTemperature ?? '';
  const targetHum = selectedEquipment.targetHumidity ?? '';

  // Увлажнитель
  const humidifierItem = getEquippedItem(selectedEquipment.humidifierId);
  const humidifierData = humidifierItem?.equipment && 'capacity' in humidifierItem.equipment ? humidifierItem.equipment : null;
  const currentWater = plant?.humidifierWater ?? 0;
  const maxWater = humidifierData?.capacity || 0;

  // Регулируемая вытяжка
  const varExhaustItem = getEquippedItem(selectedEquipment.variableExhaustId);
  const manualSpeed = selectedEquipment.exhaustManualSpeed;
  const varExhaustData = varExhaustItem?.equipment && 'minPower' in varExhaustItem.equipment ? varExhaustItem.equipment : null;

  // Датчики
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

  return (
    <div className="min-h-screen bg-gradient-to-b from-green-50 to-white pb-20">
      <div className="max-w-md mx-auto px-4 py-6">
        <h1 className="text-2xl font-bold text-green-700 mb-4">⚙️ Настройки</h1>

        {!hasAnySettings ? (
          <p className="text-gray-500 text-center mt-8">
            Нет экипированного оборудования с настройками.
            <br />
            Купите и экипируйте устройства в магазине и инвентаре.
          </p>
        ) : (
          <>
            {/* ЛАМПА */}
            {lightItem && lightData && (
              <Card className="mb-4">
                <h3 className="font-semibold text-gray-800">💡 {lightItem.name}</h3>
                {isLightDimmable && (
                  <div className="mt-2">
                    <label className="text-sm text-gray-600">Диммер: {currentDimLevel}%</label>
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={currentDimLevel}
                      onChange={(e) => setLightDimLevel(Number(e.target.value))}
                      className="w-full mt-1"
                    />
                  </div>
                )}
                {lightData.spectrumModes && lightData.spectrumModes.length > 1 && (
                  <div className="mt-2">
                    <label className="text-sm text-gray-600">Спектр:</label>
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
                <div className="mt-2 flex gap-2">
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
              </Card>
            )}

            {/* ТАЙМЕР */}
            {timerItem && (
              <Card className="mb-4">
                <h3 className="font-semibold text-gray-800">⏰ {timerItem.name}</h3>
                <div className="flex gap-4 mt-2 items-end">
                  <div>
                    <label className="text-sm text-gray-600">Вкл (ч)</label>
                    <input
                      type="number"
                      min="0"
                      max="23"
                      value={onHour}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        if (val >= 0 && val <= 23) setTimerHours(val, offHour);
                      }}
                      className="w-16 px-2 py-1 border rounded"
                    />
                  </div>
                  <div>
                    <label className="text-sm text-gray-600">Выкл (ч)</label>
                    <input
                      type="number"
                      min="0"
                      max="23"
                      value={offHour}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        if (val >= 0 && val <= 23) setTimerHours(onHour, val);
                      }}
                      className="w-16 px-2 py-1 border rounded"
                    />
                  </div>
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  День: {String(onHour).padStart(2, '0')}:00 – {String(offHour).padStart(2, '0')}:00
                  <br />
                  Длительность: {offHour > onHour ? offHour - onHour : offHour - onHour + 24} ч
                </p>
              </Card>
            )}

            {/* КЛИМАТ-КОНТРОЛЬ */}
            {climateItem && (
              <Card className="mb-4">
                <h3 className="font-semibold text-gray-800">🌡️ {climateItem.name}</h3>
                <div className="mt-2">
                  <label className="text-sm text-gray-600">Целевая температура (°C)</label>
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
                    className="w-20 px-2 py-1 border rounded ml-2"
                    placeholder="–"
                  />
                </div>
                <div className="mt-2">
                  <label className="text-sm text-gray-600">Целевая влажность (%)</label>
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
                    className="w-20 px-2 py-1 border rounded ml-2"
                    placeholder="–"
                  />
                </div>
                <div className="mt-3 text-xs border-t pt-2 border-gray-100">
                  <div className="flex items-center gap-2">
                    <span>🌡️ Датчик температуры:</span>
                    {selectedEquipment.sensorTempId ? (
                      <span className="text-green-600 font-medium">✅ установлен</span>
                    ) : (
                      <span className="text-red-500 font-medium">❌ не установлен (нужен для управления вытяжкой)</span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                    <span>💧 Датчик влажности воздуха:</span>
                    {selectedEquipment.sensorHumidityId ? (
                      <span className="text-green-600 font-medium">✅ установлен</span>
                    ) : (
                      <span className="text-red-500 font-medium">❌ не установлен (нужен для управления увлажнителем)</span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                    <span>🌬️ Датчик CO₂:</span>
                    {selectedEquipment.sensorCo2Id ? (
                      <span className="text-green-600 font-medium">✅ установлен</span>
                    ) : (
                      <span className="text-gray-400 font-medium">⏳ не требуется для управления</span>
                    )}
                  </div>
                </div>
              </Card>
            )}

            {/* УВЛАЖНИТЕЛЬ */}
            {humidifierItem && humidifierData && (
              <Card className="mb-4">
                <h3 className="font-semibold text-gray-800">💧 {humidifierItem.name}</h3>
                <div className="flex justify-between items-center mt-2">
                  <span className="text-sm text-gray-600">Вода: {currentWater.toFixed(1)} / {maxWater} л</span>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      refillHumidifier();
                      const newWater = maxWater;
                      updateHumidifierWater(newWater);
                    }}
                    disabled={currentWater >= maxWater}
                  >
                    Долить
                  </Button>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2 mt-1">
                  <div
                    className="bg-blue-500 h-2 rounded-full transition-all"
                    style={{ width: `${(currentWater / maxWater) * 100}%` }}
                  />
                </div>
                <div className="mt-2 flex gap-2">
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
              </Card>
            )}

            {/* РЕГУЛИРУЕМАЯ ВЫТЯЖКА */}
            {varExhaustItem && varExhaustData && (
              <Card className="mb-4">
                <h3 className="font-semibold text-gray-800">🌀 {varExhaustItem.name}</h3>
                <div className="mt-2">
                  <label className="text-sm text-gray-600">Ручная скорость: {manualSpeed !== null ? `${manualSpeed}%` : 'Авто'}</label>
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
                    className="w-full mt-1"
                  />
                  <div className="flex justify-between text-xs text-gray-500 mt-1">
                    <span>0 (Авто)</span>
                    <span>100%</span>
                  </div>
                </div>
                <div className="flex gap-2 mt-2">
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
                <p className="text-xs text-gray-500 mt-1">
                  Мощность: {manualSpeed !== null
                    ? `${Math.round(varExhaustData.minPower + (varExhaustData.maxPower - varExhaustData.minPower) * (manualSpeed / 100))} м³/ч`
                    : 'Управляется климат-контролем (если есть)'}
                </p>
              </Card>
            )}

            {/* АВТОМАТИЗАЦИЯ (полив и дозатор) */}
            {(autoWaterItem || autoFertilizerItem) && (
              <Card className="mb-4">
                <h3 className="font-semibold text-gray-800">⚙️ Автоматизация</h3>

                {/* Автополив */}
                {autoWaterItem && (
                  <div className="mt-2 border-b border-gray-100 pb-2">
                    <div className="flex items-center gap-2">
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
                    <div className="mt-2">
                      <label className="text-sm text-gray-600">Режим:</label>
                      <div className="flex gap-2 mt-1">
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
                        <p className="text-xs text-red-500 mt-1">Для режима датчика требуется датчик влажности субстрата</p>
                      )}
                    </div>
                    {selectedEquipment.autoWaterMode === 'timer' && (
                      <div className="mt-2">
                        <label className="text-sm text-gray-600">Интервал (сек):</label>
                        <input
                          type="number"
                          min="60"
                          step="60"
                          value={selectedEquipment.autoWaterInterval}
                          onChange={(e) => setAutoWaterInterval(Number(e.target.value))}
                          className="w-20 px-2 py-1 border rounded ml-2"
                        />
                      </div>
                    )}
                    {selectedEquipment.autoWaterMode === 'sensor' && (
                      <div className="mt-2">
                        <label className="text-sm text-gray-600">Порог влажности (%):</label>
                        <input
                          type="number"
                          min="10"
                          max="90"
                          step="5"
                          value={selectedEquipment.autoWaterThreshold}
                          onChange={(e) => setAutoWaterThreshold(Number(e.target.value))}
                          className="w-20 px-2 py-1 border rounded ml-2"
                        />
                      </div>
                    )}
                  </div>
                )}

                {/* Дозатор удобрений */}
                {autoFertilizerItem && (
                  <div className="mt-2">
                    <div className="flex items-center gap-2">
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
                    <div className="grid grid-cols-3 gap-2 mt-2">
                      <div>
                        <label className="text-xs text-gray-600">N (Азот)</label>
                        <input
                          type="number"
                          min="0"
                          max="100"
                          step="5"
                          value={selectedEquipment.autoFertilizerTargetN ?? 50}
                          onChange={(e) => setAutoFertilizerTargetN(Number(e.target.value))}
                          className="w-full px-2 py-1 border rounded text-sm"
                        />
                      </div>
                      <div>
                        <label className="text-xs text-gray-600">P (Фосфор)</label>
                        <input
                          type="number"
                          min="0"
                          max="100"
                          step="5"
                          value={selectedEquipment.autoFertilizerTargetP ?? 50}
                          onChange={(e) => setAutoFertilizerTargetP(Number(e.target.value))}
                          className="w-full px-2 py-1 border rounded text-sm"
                        />
                      </div>
                      <div>
                        <label className="text-xs text-gray-600">K (Калий)</label>
                        <input
                          type="number"
                          min="0"
                          max="100"
                          step="5"
                          value={selectedEquipment.autoFertilizerTargetK ?? 50}
                          onChange={(e) => setAutoFertilizerTargetK(Number(e.target.value))}
                          className="w-full px-2 py-1 border rounded text-sm"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </Card>
            )}

            {/* КОНДИЦИОНЕР */}
            {coolerItem && coolerData && (
              <Card className="mb-4">
                <h3 className="font-semibold text-gray-800">❄️ {coolerItem.name}</h3>
                <p className="text-sm text-gray-600">
                  Охлаждение: {coolerData.coolingPower} ед.
                </p>
                <div className="mt-2 flex gap-2">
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
              </Card>
            )}

            {/* CO₂-ГЕНЕРАТОР */}
            {co2Item && co2Data && (
              <Card className="mb-4">
                <h3 className="font-semibold text-gray-800">🌬️ {co2Item.name}</h3>
                <p className="text-sm text-gray-600">
                  +{co2Data.co2Boost} ppm
                  <br />
                  Остаток: {co2Remaining > 0 ? `${Math.round(co2Remaining)} ч` : 'пусто'}
                </p>
                <Button
                  size="sm"
                  variant="secondary"
                  className="mt-2"
                  onClick={() => refillCo2()}
                  disabled={co2Remaining > 0}
                >
                  Заправить (50💰)
                </Button>
                <div className="mt-2">
                  <label className="text-sm text-gray-600">Целевой CO₂ (ppm)</label>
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
                    className="w-24 px-2 py-1 border rounded ml-2"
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
              </Card>
            )}

            {/* ДАТЧИКИ (только статус) */}
            {(sensorCo2 || sensorTemp || sensorHumidity || sensorSubstrate) && (
              <Card className="mb-4">
                <h3 className="font-semibold text-gray-800">📊 Датчики</h3>
                {sensorCo2 && (
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-sm">🌬️ {sensorCo2.name}</span>
                    <span className="text-xs text-green-600">активен</span>
                  </div>
                )}
                {sensorTemp && (
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-sm">🌡️ {sensorTemp.name}</span>
                    <span className="text-xs text-green-600">активен</span>
                  </div>
                )}
                {sensorHumidity && (
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-sm">💧 {sensorHumidity.name}</span>
                    <span className="text-xs text-green-600">активен</span>
                  </div>
                )}
                {sensorSubstrate && (
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-sm">💧 {sensorSubstrate.name}</span>
                    <span className="text-xs text-green-600">активен</span>
                  </div>
                )}
              </Card>
            )}
          </>
        )}
      </div>
      <TabBar />
    </div>
  );
};