import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useGameStore } from '../store/gameStore';
import { getEquipmentImage, seedImages } from '../data/imagePaths';
import { ImageWithFallback } from '../components/UI/ImageWithFallback';
import { Button, Card, TabBar, Icon } from '../components/UI';
import { useNotification } from '../hooks/useNotification';
import { SEED_STRAINS } from '../data/seedData';
import { EQUIPMENT_SHOP } from '../config/equipment';

type Tab = 'all' | 'seeds' | 'equipment' | 'treatment';

// 🔥 Список типов, которые можно экипировать (добавлены auto-ph-meter и auto-tds-meter)
const EQUIPPABLE_TYPES = new Set([
  'pot', 'light', 'substrate', 'box', 'exhaust', 'fan',
  'auto-water', 'auto-fertilizer', 'cooler', 'co2', 'timer',
  'sensor-co2', 'sensor-temp', 'sensor-humidity', 'sensor-substrate',
  'climate', 'humidifier', 'variable-exhaust',
  'ph-meter', 'tds-meter',
  'auto-ph-meter', 'auto-tds-meter', // 🔥 добавлено
]);

export const Inventory = () => {
  const { inventory, selectedEquipment, equipItem, unequipItem, sellItem, profile } = useGameStore();
  const { success, error } = useNotification();

  const [activeTab, setActiveTab] = useState<Tab>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const playerLevel = profile.level;

  const isEquipped = (id: string) => {
    return Object.values(selectedEquipment).some(value => value === id);
  };

  // 🔥 Определяем тип для экипировки (добавлены проверки для auto-ph-meter и auto-tds-meter)
  const getEquipmentType = (item: any): string | null => {
    // Сначала проверяем по id (новые типы)
    if (item.id.startsWith('ph-meter')) return 'ph-meter';
    if (item.id.startsWith('tds-meter')) return 'tds-meter';
    if (item.id.startsWith('auto-ph-meter')) return 'auto-ph-meter';
    if (item.id.startsWith('auto-tds-meter')) return 'auto-tds-meter';

    // Существующая логика
    if (EQUIPPABLE_TYPES.has(item.type)) {
      return item.type;
    }
    const map: Record<string, string> = {
      'pot': 'pot',
      'light': 'light',
      'substrate': 'substrate',
      'box': 'box',
      'exhaust': 'exhaust',
      'fan': 'fan',
      'auto-water': 'auto-water',
      'auto-fertilizer': 'auto-fertilizer',
      'cooler': 'cooler',
      'co2': 'co2',
      'timer': 'timer',
      'sensor-co2': 'sensor-co2',
      'sensor-temp': 'sensor-temp',
      'sensor-humidity': 'sensor-humidity',
      'sensor-substrate': 'sensor-substrate',
      'climate': 'climate',
      'humidifier': 'humidifier',
      'variable-exhaust': 'variable-exhaust',
    };
    if (map[item.id]) return map[item.id];
    for (const [key, value] of Object.entries(map)) {
      if (item.id.startsWith(key)) return value;
    }
    return null;
  };

  const getRequiredLevel = (id: string): number => {
    const seed = SEED_STRAINS.find(s => s.id === id);
    if (seed) return seed.requiredLevel || 1;
    const allEquip = Object.values(EQUIPMENT_SHOP).flatMap((arr: any[]) => arr);
    const equip = allEquip.find(e => e.id === id);
    if (equip) return equip.requiredLevel || 1;
    return 1;
  };

  const handleEquipToggle = (item: any) => {
    const type = getEquipmentType(item);
    if (!type) {
      error('❌ Этот предмет нельзя экипировать');
      return;
    }
    if (isEquipped(item.id)) {
      unequipItem(type);
      success(`✅ ${item.name} снят`);
    } else {
      const requiredLevel = getRequiredLevel(item.id);
      if (playerLevel < requiredLevel) {
        error(`❌ Требуется уровень ${requiredLevel}`);
        return;
      }
      equipItem(type, item.id);
      success(`✅ ${item.name} экипирован`);
    }
  };

  const handleSell = (item: any) => {
    if (isEquipped(item.id)) {
      error(`❌ ${item.name} экипирован. Снимите его перед продажей.`);
      return;
    }
    const isSuccess = sellItem(item.id);
    if (isSuccess) {
      success(`✅ ${item.name} продан!`);
    } else {
      error(`❌ Не удалось продать ${item.name}`);
    }
  };

  const filteredItems = useMemo(() => {
    let items = [...inventory];
    if (activeTab === 'seeds') items = items.filter(i => i.type === 'seed');
    else if (activeTab === 'equipment') items = items.filter(i => i.type !== 'seed' && i.type !== 'treatment');
    else if (activeTab === 'treatment') items = items.filter(i => i.type === 'treatment');
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      items = items.filter(i => i.name.toLowerCase().includes(q));
    }
    return items;
  }, [inventory, activeTab, searchQuery]);

  const equippedItems = filteredItems.filter(item => isEquipped(item.id));
  const nonEquippedItems = filteredItems.filter(item => !isEquipped(item.id));

  const getImageSrc = (item: any) => {
    if (item.type === 'seed') {
      const category = SEED_STRAINS.find(s => s.id === item.id)?.category;
      return category && seedImages[category];
    }
    return getEquipmentImage(item.id);
  };

  const getFallbackEmoji = (item: any) => {
    if (item.type === 'seed') return '🌱';
    if (item.type === 'treatment') return '💊';
    return '🔧';
  };

  const renderItemCard = (item: any, isEquippedItem: boolean) => {
    const imageSrc = getImageSrc(item);
    const fallback = getFallbackEmoji(item);
    const canEquip = getEquipmentType(item) !== null;
    const requiredLevel = getRequiredLevel(item.id);
    const isLocked = playerLevel < requiredLevel;

    return (
      <motion.div
        key={item.id}
        layout
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.8 }}
        transition={{ duration: 0.2 }}
        whileHover={{ y: -2, boxShadow: '0 8px 24px rgba(0,0,0,0.08)' }}
        className={isLocked ? 'opacity-60' : ''}
      >
        <Card className="flex flex-col items-center p-3 h-full">
          <div className="relative w-12 h-12 flex items-center justify-center">
            {imageSrc ? (
              <ImageWithFallback
                src={imageSrc}
                fallback={<span className="text-3xl">{fallback}</span>}
                className="w-12 h-12 object-contain"
                alt={item.name}
              />
            ) : (
              <span className="text-3xl">{fallback}</span>
            )}
            {isEquippedItem && (
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-success text-white text-xs flex items-center justify-center">
                ✓
              </span>
            )}
            {isLocked && (
              <span className="absolute -top-1 -left-1 text-xs text-red-500" title={`Доступно с ${requiredLevel} уровня`}>
                🔒
              </span>
            )}
          </div>
          <p className="font-medium text-xs text-center mt-1 text-surface-800 dark:text-surface-100 line-clamp-2">
            {item.name}
          </p>
          <p className="text-xs text-surface-500 dark:text-surface-400">x{item.quantity}</p>
          <div className="flex flex-wrap gap-1 mt-2 w-full">
            {canEquip && (
              <motion.div whileTap={{ scale: 0.9 }} className="flex-1">
                <Button
                  size="sm"
                  variant={isEquippedItem ? 'danger' : (isLocked ? 'outline' : 'secondary')}
                  className="w-full text-xs"
                  onClick={() => handleEquipToggle(item)}
                  disabled={isLocked}
                >
                  {isEquippedItem ? 'Снять' : (isLocked ? '🔒' : 'Экип.')}
                </Button>
              </motion.div>
            )}
            {!isEquippedItem && (
              <motion.div whileTap={{ scale: 0.9 }} className="flex-1">
                <Button
                  size="sm"
                  variant="outline"
                  className="w-full text-xs"
                  onClick={() => handleSell(item)}
                >
                  Продать
                </Button>
              </motion.div>
            )}
          </div>
        </Card>
      </motion.div>
    );
  };

  const tabs: { key: Tab; label: string; icon: string }[] = [
    { key: 'all', label: 'Все', icon: 'ui.inventory' },
    { key: 'seeds', label: 'Семена', icon: 'plant.seed' },
    { key: 'equipment', label: 'Оборудование', icon: 'equipment.pot' },
    { key: 'treatment', label: 'Лечение', icon: 'action.treat' },
  ];

  return (
    <div className="min-h-screen bg-gradient-green pb-20">
      <div className="max-w-md mx-auto px-4 py-6">
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex justify-between items-center mb-4"
        >
          <h1 className="text-2xl font-bold text-primary-700">
            <Icon name="ui.inventory" size="lg" className="mr-2" /> Инвентарь
          </h1>
          <span className="text-sm text-surface-500">
            {inventory.length} предметов
          </span>
        </motion.div>

        {inventory.length === 0 ? (
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-surface-500 text-center mt-12"
          >
            Инвентарь пуст. Купи что-нибудь в магазине!
          </motion.p>
        ) : (
          <>
            <div className="mb-4">
              <input
                type="text"
                placeholder="🔍 Поиск..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full px-4 py-2 rounded-xl border border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-800 text-surface-800 dark:text-surface-100 placeholder-surface-400 focus:outline-none focus:ring-2 focus:ring-primary-400"
              />
            </div>

            <div className="flex gap-2 mb-4 overflow-x-auto pb-1">
              {tabs.map((tab) => (
                <motion.button
                  key={tab.key}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setActiveTab(tab.key)}
                  className={`px-3 py-1 rounded-full text-sm font-medium whitespace-nowrap transition ${
                    activeTab === tab.key
                      ? 'bg-primary-500 text-white'
                      : 'bg-surface-100 dark:bg-surface-700 text-surface-600 dark:text-surface-300 hover:bg-surface-200'
                  }`}
                >
                  <span className="flex items-center gap-1">
                    <Icon name={tab.icon as any} size="sm" />
                    {tab.label}
                  </span>
                </motion.button>
              ))}
            </div>

            <AnimatePresence mode="wait">
              {filteredItems.length === 0 ? (
                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="text-surface-500 text-center mt-8"
                >
                  Нет предметов в этой категории
                </motion.p>
              ) : (
                <motion.div
                  key={activeTab + searchQuery}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  {equippedItems.length > 0 && (
                    <div className="mb-4">
                      <h2 className="text-sm font-semibold text-surface-600 dark:text-surface-300 mb-2 flex items-center gap-2">
                        <span>✅ Экипированное</span>
                        <span className="text-xs text-surface-400">({equippedItems.length})</span>
                      </h2>
                      <div className="grid grid-cols-3 gap-2">
                        {equippedItems.map((item) => renderItemCard(item, true))}
                      </div>
                    </div>
                  )}

                  {nonEquippedItems.length > 0 && (
                    <div>
                      <h2 className="text-sm font-semibold text-surface-600 dark:text-surface-300 mb-2 flex items-center gap-2">
                        <span>📦 В наличии</span>
                        <span className="text-xs text-surface-400">({nonEquippedItems.length})</span>
                      </h2>
                      <div className="grid grid-cols-3 gap-2">
                        {nonEquippedItems.map((item) => renderItemCard(item, false))}
                      </div>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            {equippedItems.length > 0 && (
              <div className="mt-6">
                <motion.div whileTap={{ scale: 0.95 }}>
                  <Button
                    variant="danger"
                    size="sm"
                    className="w-full"
                    onClick={() => {
                      if (window.confirm('Сбросить всю экипировку?')) {
                        const types = [
                          'pot', 'light', 'substrate', 'box', 'exhaust', 'fan',
                          'auto-water', 'auto-fertilizer', 'cooler', 'co2', 'timer',
                          'sensor-co2', 'sensor-temp', 'sensor-humidity', 'sensor-substrate',
                          'climate', 'humidifier', 'variable-exhaust',
                          'ph-meter', 'tds-meter',
                          'auto-ph-meter', 'auto-tds-meter', // 🔥 добавлено
                        ];
                        types.forEach(t => unequipItem(t));
                        success('✅ Вся экипировка сброшена');
                      }
                    }}
                  >
                    Сбросить всё
                  </Button>
                </motion.div>
              </div>
            )}
          </>
        )}
      </div>
      <TabBar />
    </div>
  );
};