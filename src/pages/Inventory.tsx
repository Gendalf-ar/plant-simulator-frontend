// src/pages/Inventory.tsx

import { useState } from 'react';
import { useGameStore } from '../store/gameStore';
import { equipmentImages, seedImages } from '../data/imagePaths';
import { ImageWithFallback } from '../components/UI/ImageWithFallback';
import { Button, Card, TabBar } from '../components/UI';

export const Inventory = () => {
  const { inventory, selectedEquipment, equipItem, unequipItem, sellItem } = useGameStore();
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const showMessage = (text: string, type: 'success' | 'error') => {
    setMessage({ text, type });
    setTimeout(() => setMessage(null), 3000);
  };

  const isEquipped = (id: string) => {
    return (
      selectedEquipment.potId === id ||
      selectedEquipment.lightId === id ||
      selectedEquipment.substrateId === id ||
      selectedEquipment.boxId === id ||
      selectedEquipment.exhaustId === id ||
      selectedEquipment.fanId === id ||
      selectedEquipment.autoWaterId === id ||
      selectedEquipment.autoFertilizerId === id ||
      selectedEquipment.coolerId === id ||
      selectedEquipment.co2GeneratorId === id ||
      selectedEquipment.timerId === id ||
      selectedEquipment.sensorCo2Id === id ||
      selectedEquipment.sensorTempId === id ||
      selectedEquipment.sensorHumidityId === id ||
      selectedEquipment.sensorSubstrateId === id ||
      selectedEquipment.climateControllerId === id ||
      selectedEquipment.humidifierId === id ||
      selectedEquipment.variableExhaustId === id
    );
  };

  const getTypeFromId = (id: string): string | undefined => {
    const prefix = id.split('-')[0];
    if (prefix === 'pot') return 'pot';
    if (prefix === 'light' || prefix === 'led' || prefix === 'hps' || prefix === 'fluo') return 'light';
    if (prefix === 'substrate') return 'substrate';
    if (prefix === 'box') return 'box';
    if (id.startsWith('vent-exhaust')) return 'exhaust';
    if (id.startsWith('vent-fan')) return 'fan';
    if (prefix === 'vent') {
      const item = inventory.find(i => i.id === id);
      if (item?.equipment && 'type' in item.equipment) {
        const vent = item.equipment as any;
        if (vent.type === 'exhaust') return 'exhaust';
        if (vent.type === 'fan') return 'fan';
      }
    }
    if (prefix === 'timer') return 'timer';
    if (prefix === 'co2') return 'co2';
    if (prefix === 'cooler') return 'cooler';
    if (prefix === 'auto') {
      if (id === 'auto-water') return 'auto-water';
      if (id === 'auto-fertilizer') return 'auto-fertilizer';
    }
    if (id === 'sensor-co2' || id === 'sensor-temp' || id === 'sensor-humidity' || id === 'sensor-substrate') return id;
    if (prefix === 'sensor') {
      const item = inventory.find(i => i.id === id);
      if (item?.equipment && 'type' in item.equipment) {
        const sensor = item.equipment as any;
        if (sensor.type === 'co2') return 'sensor-co2';
        if (sensor.type === 'temperature') return 'sensor-temp';
        if (sensor.type === 'humidity') return 'sensor-humidity';
        if (sensor.type === 'substrate-moisture') return 'sensor-substrate';
      }
      return 'sensor-co2';
    }
    if (prefix === 'climate') return 'climate';
    if (prefix === 'humidifier') return 'humidifier';
    if (prefix === 'vexhaust') return 'variable-exhaust';
    return undefined;
  };

  const handleSell = (item: any) => {
    if (isEquipped(item.id)) {
      showMessage(`❌ ${item.name} экипирован. Снимите его перед продажей.`, 'error');
      return;
    }
    const success = sellItem(item.id);
    if (success) {
      showMessage(`✅ ${item.name} продан!`, 'success');
    } else {
      showMessage(`❌ Не удалось продать ${item.name}`, 'error');
    }
  };

  const allItems = inventory.filter(item => item.type !== 'treatment');
  const equippedItems = allItems.filter(item => isEquipped(item.id));
  const nonEquippedItems = allItems.filter(item => !isEquipped(item.id));
  const treatments = inventory.filter(item => item.type === 'treatment');

  const renderItemCard = (item: any, isEquippedItem: boolean) => {
    const imageSrc = item.type === 'seed' ? seedImages[item.id] : equipmentImages[item.id];
    const fallback = item.type === 'seed' ? '🌱' : '🔧';
    const type = getTypeFromId(item.id);

    const handleEquip = () => {
      if (type) {
        isEquippedItem ? unequipItem(type) : equipItem(type, item.id);
      }
    };

    return (
      <Card key={item.id} className="flex flex-col items-center p-3">
        <ImageWithFallback
          src={imageSrc}
          fallback={<span className="text-3xl">{fallback}</span>}
          className="w-12 h-12 object-contain"
          alt={item.name}
        />
        <p className="font-medium text-xs text-center mt-1">{item.name}</p>
        <p className="text-xs text-gray-500">x{item.quantity}</p>
        <div className="flex flex-wrap gap-1 mt-1 w-full">
          {type && (
            <Button
              size="sm"
              variant={isEquippedItem ? 'danger' : 'secondary'}
              className="flex-1 text-xs"
              onClick={handleEquip}
            >
              {isEquippedItem ? 'Снять' : 'Экип.'}
            </Button>
          )}
          {!isEquippedItem && (
            <Button
              size="sm"
              variant="outline"
              className="flex-1 text-xs"
              onClick={() => handleSell(item)}
            >
              Продать
            </Button>
          )}
        </div>
      </Card>
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-green-50 to-white pb-20">
      <div className="max-w-md mx-auto px-4 py-6">
        <h1 className="text-2xl font-bold text-green-700 mb-4">🎒 Инвентарь</h1>

        {message && (
          <div className={`fixed top-4 left-1/2 transform -translate-x-1/2 z-50 px-4 py-2 rounded-xl shadow-lg transition-all duration-300 ${message.type === 'success' ? 'bg-green-500 text-white' : 'bg-red-500 text-white'}`}>
            {message.text}
          </div>
        )}

        {inventory.length === 0 ? (
          <p className="text-gray-500 text-center mt-12">Инвентарь пуст. Купи что-нибудь в магазине!</p>
        ) : (
          <>
            {equippedItems.length > 0 && (
              <div className="mb-4">
                <h2 className="text-lg font-semibold text-gray-800 mb-2">✅ Экипированное</h2>
                <div className="grid grid-cols-3 gap-2">
                  {equippedItems.map(item => renderItemCard(item, true))}
                </div>
              </div>
            )}

            {nonEquippedItems.length > 0 && (
              <div className="mb-4">
                <h2 className="text-lg font-semibold text-gray-800 mb-2">📦 В наличии</h2>
                <div className="grid grid-cols-3 gap-2">
                  {nonEquippedItems.map(item => renderItemCard(item, false))}
                </div>
              </div>
            )}

            {treatments.length > 0 && (
              <div className="mb-4">
                <h2 className="text-lg font-semibold text-gray-800 mb-2">💊 Лечение</h2>
                <div className="grid grid-cols-3 gap-2">
                  {treatments.map((item) => (
                    <Card key={item.id} className="flex flex-col items-center p-3">
                      <span className="text-3xl">💊</span>
                      <p className="font-medium text-xs text-center mt-1">{item.name}</p>
                      <p className="text-xs text-gray-500">x{item.quantity}</p>
                      <Button
                        size="sm"
                        variant="outline"
                        className="mt-1 w-full text-xs"
                        onClick={() => handleSell(item)}
                      >
                        Продать
                      </Button>
                    </Card>
                  ))}
                </div>
              </div>
            )}

            {/* Кнопка сброса экипировки */}
            <div className="mt-4">
              <Button
                variant="danger"
                size="sm"
                onClick={() => {
                  if (window.confirm('Сбросить всю экипировку?')) {
                    const types = [
                      'pot', 'light', 'substrate', 'box', 'exhaust', 'fan',
                      'auto-water', 'auto-fertilizer', 'cooler', 'co2', 'timer',
                      'sensor-co2', 'sensor-temp', 'sensor-humidity', 'sensor-substrate',
                      'climate', 'humidifier', 'variable-exhaust'
                    ];
                    types.forEach(t => unequipItem(t));
                    showMessage('✅ Вся экипировка сброшена', 'success');
                  }
                }}
              >
                Сбросить всё
              </Button>
            </div>
          </>
        )}
      </div>
      <TabBar />
    </div>
  );
};