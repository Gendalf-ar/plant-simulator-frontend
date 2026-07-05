// src/pages/Shop.tsx

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useGameStore } from '../store/gameStore';
import { shopService } from '../services/shopService';
import type { ShopItem } from '../types/shop';
import { PlantVariety } from '../types/plant';
import { Button, Card, TabBar, Icon } from '../components/UI';
import { seedImages } from '../data/imagePaths';
import { ImageWithFallback } from '../components/UI/ImageWithFallback';
import { useNotification } from '../hooks/useNotification';

// Маппинг категорий для покупки оборудования (из gameStore)
const categoryToEquipmentType: Record<string, string> = {
  'Горшки': 'pot',
  'Освещение': 'light',
  'Субстраты': 'substrate',
  'Боксы': 'box',
  'Вентиляция': 'ventilation',
  'Лечение': 'treatment',
  'Автоматизация': 'automation',
  'Кондиционеры': 'cooler',
  'CO₂-генераторы': 'co2',
  'Таймеры': 'timer',
  'Датчики': 'sensor',
  'Климат-контроль': 'climate',
  'Увлажнители': 'humidifier',
  'Регулируемые вытяжки': 'variable-exhaust',
};

type Page = 'root' | 'seeds-varieties' | 'seeds-strains' | 'equipment-list';

export const Shop = () => {
  const { buySeed, buyEquipment, profile } = useGameStore();
  const { success, error } = useNotification();

  const [page, setPage] = useState<Page>('root');
  const [selectedVariety, setSelectedVariety] = useState<PlantVariety | null>(null);
  const [selectedEquipmentCategory, setSelectedEquipmentCategory] = useState<string | null>(null);
  const [expandedItemId, setExpandedItemId] = useState<string | null>(null);

  const handleBuy = (item: ShopItem) => {
    let isSuccess = false;
    if (item.type === 'seed') {
      isSuccess = buySeed(item.id);
    } else if (item.type === 'equipment' || item.type === 'treatment') {
      const type = categoryToEquipmentType[item.category];
      if (type) {
        isSuccess = buyEquipment(type, item.id);
      } else {
        error('❌ Ошибка покупки');
        return;
      }
    } else {
      error('❌ Неподдерживаемый тип товара');
      return;
    }
    if (isSuccess) {
      success('✅ Куплено!');
    } else {
      error('❌ Недостаточно монет!');
    }
  };

  const toggleExpand = (id: string) => {
    setExpandedItemId(expandedItemId === id ? null : id);
  };

  const goBack = () => {
    if (page === 'seeds-strains') {
      setPage('seeds-varieties');
      setSelectedVariety(null);
    } else if (page === 'seeds-varieties') {
      setPage('root');
    } else if (page === 'equipment-list') {
      setPage('root');
      setSelectedEquipmentCategory(null);
    }
  };

  const seedVarieties = shopService.getSeedVarieties();
  const equipmentCategories = shopService.getEquipmentCategories();

  let items: ShopItem[] = [];
  let title = 'Магазин';
  let showBack = false;

  if (page === 'root') {
    title = 'Магазин';
    showBack = false;
  } else if (page === 'seeds-varieties') {
    title = 'Выберите вид';
    showBack = true;
  } else if (page === 'seeds-strains' && selectedVariety) {
    const varietyLabel = shopService.getSeedVarieties().find(v => v.key === selectedVariety)?.label || '';
    title = varietyLabel;
    showBack = true;
    items = shopService.getSeedsByVariety(selectedVariety);
  } else if (page === 'equipment-list' && selectedEquipmentCategory) {
    title = selectedEquipmentCategory;
    showBack = true;
    items = shopService.getByCategory(selectedEquipmentCategory);
  }

  return (
    <div className="min-h-screen bg-gradient-green pb-20">
      <div className="max-w-md mx-auto px-4 py-6">
        {/* Шапка с анимацией */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex justify-between items-center mb-4"
        >
          <div className="flex items-center gap-2">
            {showBack && (
              <motion.button
                whileTap={{ scale: 0.9 }}
                onClick={goBack}
                className="text-2xl"
              >
                <Icon name="common.back" size="lg" />
              </motion.button>
            )}
            <h1 className="text-2xl font-bold text-primary-700">
              {page === 'root' ? <Icon name="ui.shop" size="lg" className="mr-2" /> : null}
              {title}
            </h1>
          </div>
          <motion.span
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-sm font-semibold text-surface-600 flex items-center gap-1"
          >
            <Icon name="common.coins" size="sm" /> {profile.coins}
          </motion.span>
        </motion.div>

        {/* Основной контент с анимацией переходов */}
        <AnimatePresence mode="wait">
          <motion.div
            key={page}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3 }}
          >
            {/* Корневой экран */}
            {page === 'root' && (
              <div className="grid grid-cols-3 gap-3">
                {/* Плитка "Семена" */}
                <motion.div
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setPage('seeds-varieties')}
                  className="bg-gradient-to-br from-green-100 to-green-200 rounded-xl p-4 flex flex-col items-center justify-center shadow-card cursor-pointer hover:shadow-card-hover transition"
                >
                  <Icon name="plant.seed" size="xl" />
                  <span className="text-xs font-medium text-surface-700 mt-1 text-center">Семена</span>
                </motion.div>

                {/* Категории оборудования с анимацией появления */}
                {equipmentCategories.map((cat, index) => (
                  <motion.div
                    key={cat.key}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => {
                      setSelectedEquipmentCategory(cat.label);
                      setPage('equipment-list');
                    }}
                    className={`${cat.color} rounded-xl p-4 flex flex-col items-center justify-center shadow-card cursor-pointer hover:shadow-card-hover transition`}
                  >
                    <Icon name={cat.iconKey} size="xl" />
                    <span className="text-xs font-medium text-surface-700 mt-1 text-center">{cat.label}</span>
                  </motion.div>
                ))}
              </div>
            )}

            {/* Экран выбора вида (семена) */}
            {page === 'seeds-varieties' && (
              <div className="grid grid-cols-3 gap-3">
                {seedVarieties.map((variety) => (
                  <motion.div
                    key={variety.key}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.1 }}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => {
                      setSelectedVariety(variety.key);
                      setPage('seeds-strains');
                    }}
                    className={`${variety.color} rounded-xl p-4 flex flex-col items-center justify-center shadow-card cursor-pointer hover:shadow-card-hover transition`}
                  >
                    <Icon name={variety.iconKey} size="xl" />
                    <span className="text-xs font-medium text-surface-700 mt-1 text-center">{variety.label}</span>
                  </motion.div>
                ))}
              </div>
            )}

            {/* Экран списка сортов или оборудования */}
            {(page === 'seeds-strains' || page === 'equipment-list') && (
              <div className="space-y-3">
                {items.map((item, index) => {
                  const isExpanded = expandedItemId === item.id;
                  const imageSrc = item.type === 'seed'
                    ? (seedImages[item.id] || seedImages[(item.strainData as any)?.category] || undefined)
                    : undefined;
                  const fallbackIcon = item.type === 'seed' ? 'plant.seed' : 'equipment.pot';
                  const isAutoflower = item.meta?.isAutoflower;
                  const thcContent = item.meta?.thcContent;
                  const idealConditions = item.meta?.idealConditions;

                  return (
                    <motion.div
                      key={item.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.05 }}
                      whileHover={{ scale: 1.01 }}
                    >
                      <Card className="p-3 hover:shadow-card-hover transition">
                        <div className="flex items-center gap-3">
                          {imageSrc ? (
                            <ImageWithFallback
                              src={imageSrc}
                              fallback={<Icon name={fallbackIcon} size="lg" />}
                              className="w-12 h-12 object-contain"
                              alt={item.name}
                            />
                          ) : (
                            <Icon name={fallbackIcon} size="lg" />
                          )}
                          <div className="flex-1">
                            <div className="flex justify-between items-start">
                              <div>
                                <p className="font-medium text-surface-800">{item.name}</p>
                                <p className="text-xs text-surface-500">
                                  {item.type === 'seed' && isAutoflower !== undefined
                                    ? (isAutoflower ? 'Автоцвет' : 'Фотопериодный')
                                    : item.type === 'equipment'
                                      ? 'Оборудование'
                                      : item.type === 'treatment'
                                        ? 'Лечение'
                                        : ''}
                                  {item.subcategory && ` • ${item.subcategory}`}
                                </p>
                              </div>
                              <div className="flex items-center gap-2">
                                <span className="text-sm font-bold text-primary-600">
                                  <Icon name="common.coins" size="sm" /> {item.price}
                                </span>
                                <motion.div whileTap={{ scale: 0.9 }}>
                                  <Button
                                    size="sm"
                                    variant="secondary"
                                    onClick={() => handleBuy(item)}
                                  >
                                    Купить
                                  </Button>
                                </motion.div>
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="mt-2 flex justify-end">
                          <motion.button
                            whileTap={{ scale: 0.9 }}
                            onClick={() => toggleExpand(item.id)}
                            className="text-sm text-info hover:text-info/80 flex items-center gap-1"
                          >
                            <Icon name="common.info" size="sm" />
                            <span>{isExpanded ? 'Скрыть детали' : 'Показать детали'}</span>
                          </motion.button>
                        </div>

                        <AnimatePresence>
                          {isExpanded && (
                            <motion.div
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: 'auto' }}
                              exit={{ opacity: 0, height: 0 }}
                              transition={{ duration: 0.3 }}
                              className="mt-2 p-2 bg-surface-50 dark:bg-surface-700 rounded text-xs space-y-1 overflow-hidden"
                            >
                              <p className="font-medium text-surface-700">📋 Описание</p>
                              <p className="text-surface-600">{item.description}</p>

                              {item.type === 'seed' && idealConditions && (
                                <>
                                  <p className="font-medium text-surface-700 mt-1">🌡️ Идеальные условия</p>
                                  <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-surface-600">
                                    <span>Температура: {idealConditions.tempMin}–{idealConditions.tempMax}°C</span>
                                    <span>Влажность: {idealConditions.humidityMin}–{idealConditions.humidityMax}%</span>
                                    <span>CO₂: {idealConditions.co2Min}–{idealConditions.co2Max} ppm</span>
                                    <span>NPK: {idealConditions.npk.n}:{idealConditions.npk.p}:{idealConditions.npk.k}</span>
                                    <span>Фотопериод VEG: {idealConditions.photoperiodVeg} ч</span>
                                    <span>Фотопериод FLOWER: {idealConditions.photoperiodFlower} ч</span>
                                    {isAutoflower !== undefined && (
                                      <span className="col-span-2">
                                        {isAutoflower ? '🌱 Автоцвет: цветёт автоматически' : '🌱 Фотопериодный: требует 12/12 для цветения'}
                                      </span>
                                    )}
                                    {thcContent && (
                                      <span className="col-span-2">🧪 THC: {thcContent}</span>
                                    )}
                                  </div>
                                </>
                              )}

                              {item.type === 'equipment' && item.equipmentData && (
                                <div className="text-surface-600">
                                  <p className="font-medium text-surface-700">⚙️ Характеристики</p>
                                  <pre className="text-xs whitespace-pre-wrap bg-surface-100 dark:bg-surface-800 p-1 rounded">
                                    {JSON.stringify(item.equipmentData, null, 2)}
                                  </pre>
                                </div>
                              )}
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </Card>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
      <TabBar />
    </div>
  );
};