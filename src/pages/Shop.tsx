// src/pages/Shop.tsx - исправленная версия
import { formatCoins } from '../utils/formatCoins';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useGameStore } from '../store/gameStore';
import { shopService } from '../services/shopService';
import type { ShopItem } from '../types/shop';
import { PlantVariety } from '../types/plant';
import { SoilLink } from '../components/Soil/SoilLink';
import { MarketLink } from '../components/Market/MarketLink';
import { DecorLink } from '../components/Decor/DecorLink';
import { CompareLine } from '../components/Shop/CompareLine';
import { BuyChoice } from '../components/Shop/BuyChoice';
import { canEquipOnBuy, getEquipSlot } from '../utils/equipSlot';
import { DayShop } from '../components/Shop/DayShop';
import { Button, Card, TabBar, Icon } from '../components/UI';
import { getEquipmentImage, seedImages } from '../data/imagePaths';
import { ImageWithFallback } from '../components/UI/ImageWithFallback';
import { useNotification } from '../hooks/useNotification';
import { SeedPacket } from '../components/Art/SeedPacket';
import { HABIT_NAMES } from '../config/seeds/look';
import { getWaves } from '../config/seeds/waves';
import { SEED_STRAINS } from '../data/seedData';
import { isOutdoorOnly } from '../utils/neighbors';
import { StrainBadges, StrainTraits } from '../components/UI/StrainTraits';
import { getEquipmentSpecs } from '../utils/equipmentSpecs';
import { EQUIPMENT_SHOP } from '../config/equipment';
import { formatGrowthTime, getHarvestReward } from '../utils/harvestReward';

const categoryToEquipmentType: Record<string, string> = {
  'Горшки': 'pot',
  'Гидропоника': 'pot',
  'Детали для гидропоники': 'hydroPart',
  'Освещение': 'light',
  'Субстраты': 'substrate',
  'Боксы': 'box',
  'Вентиляция': 'ventilation',
  'Лечение': 'treatment',
  'Автоматизация': 'automation',
  'Кондиционеры': 'cooler',
  'Обогреватели': 'heater',
  'CO₂-генераторы': 'co2',
  'Таймеры': 'timer',
  'Датчики': 'sensor',
  'Климат-контроль': 'climate',
  'Увлажнители': 'humidifier',
  'Регулируемые вытяжки': 'variable-exhaust',
  'Угольные фильтры': 'filter',
  'Удобрения': 'fertilizer',
  'Особые удобрения': 'booster',
  'PH-регуляторы': 'phAdjuster',
  'PH-метры': 'phMeter',
  'TDS-метры': 'tdsMeter',
  'PH-датчики авто': 'autoPHMeter',
  'TDS-датчики авто': 'autoTDSMeter',
  'Сушка': 'drying',
  'Прессы для розина': 'press',
  'Бумага и мешки': 'pressSupply',
  'Сифт и бабл хэш': 'extraction',
  'Морозилки': 'freezer',
  'Кухня': 'kitchen',
};

type Page = 'root' | 'seeds-varieties' | 'seeds-strains' | 'equipment-list';

export const Shop = () => {
  const { buySeed, buyEquipment, equipItem, selectedEquipment, profile } = useGameStore();
  const [choiceItem, setChoiceItem] = useState<ShopItem | null>(null);
  const { success, error } = useNotification();
  const completeTutorialStep = useGameStore((s) => s.completeTutorialStep);
  useEffect(() => completeTutorialStep('shop'), [completeTutorialStep]);

  // Из мастерской приходят сразу в нужный раздел: /shop?category=pressSupplies
  const [params] = useSearchParams();
  const [startCategory] = useState(() => shopService.getEquipmentCategories().find((c) => c.key === params.get('category'))?.label ?? null);
  const [page, setPage] = useState<Page>(startCategory ? 'equipment-list' : 'root');
  const [selectedVariety, setSelectedVariety] = useState<PlantVariety | null>(null);
  const [selectedEquipmentCategory, setSelectedEquipmentCategory] = useState<string | null>(startCategory);
  const [expandedItemId, setExpandedItemId] = useState<string | null>(null);

  const playerLevel = profile.level;

  /** isEquip не задан – сначала спросить, если вещь можно сразу поставить в сад */
  const handleBuy = (item: ShopItem, isEquip?: boolean) => {
    const requiredLevel = item.meta?.requiredLevel || 1;
    if (playerLevel < requiredLevel) {
      error(`Доступно с ${requiredLevel} уровня`);
      return;
    }

    if (isEquip === undefined && profile.coins >= item.price && canEquipOnBuy(item.id, selectedEquipment)) {
      setChoiceItem(item);
      return;
    }
    setChoiceItem(null);

    let isSuccess: boolean;
    if (item.type === 'seed') {
      isSuccess = buySeed(item.id);
    } else if (item.type === 'equipment' || item.type === 'treatment') {
      const type = categoryToEquipmentType[item.category];
      if (type) {
        isSuccess = buyEquipment(type, item.id);
      } else {
        error('Ошибка покупки');
        return;
      }
    } else {
      error('Неподдерживаемый тип товара');
      return;
    }
    if (isSuccess) {
      const slot = isEquip ? getEquipSlot(item.id) : null;
      if (slot) equipItem(slot, item.id);
      success(slot ? 'Куплено и экипировано!' : 'Куплено!');
    } else {
      error('Недостаточно монет!');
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
    // Без бумаги и мешков пресс не работает, поэтому показываем их сразу под прессами
    if (selectedEquipmentCategory === 'Прессы для розина') items = [...items, ...shopService.getByCategory('Бумага и мешки')];
  }

  return (
    <div className="min-h-screen bg-gradient-green pb-28">
      <div className="max-w-md mx-auto px-4 py-6">
        {/* Шапка */}
        <div className="flex justify-between items-center gap-2 mb-4">
          <div className="flex min-w-0 items-center gap-2">
            {showBack && (
              <button onClick={goBack} aria-label="Назад" className="tile w-10 h-10">
                <Icon name="common.back" size="md" />
              </button>
            )}
            <h1 key={page} className="page-title min-w-0 truncate max-[359px]:text-xl">
              {page === 'root' ? <Icon name="ui.shop" size="lg" className="mr-2" /> : null}
              {title}
            </h1>
          </div>
          <span key="balance" className="shrink-0 text-sm font-bold tabular-nums text-surface-800 dark:text-surface-100 bg-white dark:bg-surface-800 pl-1.5 pr-3 py-1.5 rounded-full shadow-card flex items-center gap-1">
            <Icon name="common.coins" size="md" className="-my-1" /> {formatCoins(profile.coins)}
          </span>
        </div>

        {/* Основной контент (без изменений) */}
        <div className="space-y-3">
          {page === 'root' && <DayShop />}
          {page === 'root' && <DecorLink />}
          {page === 'root' && <MarketLink className="mb-4" />}
          {page === 'root' && (
            <div className="grid grid-cols-3 gap-3">
              <div
                onClick={() => setPage('seeds-varieties')}
                className="shelf bg-green-100 rounded-xl px-2 py-3 flex flex-col items-center justify-center cursor-pointer"
              >
                <ImageWithFallback
                  src={seedImages.tomato}
                  fallback={<Icon name="plant.seed" size="xl" />}
                  className="w-[4.5rem] h-[4.5rem] object-contain"
                  alt="Семена"
                />
                <span className="text-xs font-bold text-surface-700 mt-1.5 text-center">Семена</span>
              </div>

              {equipmentCategories.map((cat) => (
                <div
                  key={cat.key}
                  onClick={() => {
                    setSelectedEquipmentCategory(cat.label);
                    setPage('equipment-list');
                  }}
                  className={`${cat.color} shelf rounded-xl px-2 py-3 flex flex-col items-center justify-center cursor-pointer`}
                >
                  <ImageWithFallback
                    src={getEquipmentImage(shopService.getByCategory(cat.label)[0]?.id ?? '') ?? ''}
                    fallback={<Icon name={cat.iconKey} size="xl" />}
                    className="w-[4.5rem] h-[4.5rem] object-contain"
                    alt={cat.label}
                  />
                  <span className="text-xs font-bold text-surface-700 mt-1.5 text-center">{cat.label}</span>
                </div>
              ))}
            </div>
          )}

          {page === 'seeds-varieties' && (
            <div className="grid grid-cols-3 gap-3">
              {seedVarieties.map((variety) => (
                <div
                  key={variety.key}
                  onClick={() => {
                    setSelectedVariety(variety.key);
                    setPage('seeds-strains');
                  }}
                  className={`${variety.color} shelf rounded-xl px-2 py-3 flex flex-col items-center justify-center cursor-pointer`}
                >
                  <ImageWithFallback
                    src={seedImages[variety.key]}
                    fallback={<Icon name={variety.iconKey} size="xl" />}
                    className="w-[4.5rem] h-[4.5rem] object-contain"
                    alt={variety.label}
                  />
                  <span className="text-xs font-bold text-surface-700 mt-1.5 text-center">{variety.label}</span>
                </div>
              ))}
            </div>
          )}

          {page === 'equipment-list' && selectedEquipmentCategory === 'Субстраты' && <SoilLink />}
          {(page === 'seeds-strains' || page === 'equipment-list') && (
            <div className="space-y-3">
              {items.map((item) => {
                const requiredLevel = item.meta?.requiredLevel || 1;
                const isLocked = playerLevel < requiredLevel;
                const isExpanded = expandedItemId === item.id;
                const imageSrc = item.type === 'seed'
                  ? (seedImages[item.id] || seedImages[(item.strainData as any)?.category] || undefined)
                  : getEquipmentImage(item.id);
                const fallbackIcon = item.type === 'seed' ? 'plant.seed' : 'equipment.pot';
                const isAutoflower = item.meta?.isAutoflower;
                const thcContent = item.meta?.thcContent;
                const idealConditions = item.meta?.idealConditions;
                const strain = item.type === 'seed' ? SEED_STRAINS.find((s) => s.id === item.id) : undefined;
                const plantSlots = EQUIPMENT_SHOP.boxes.find((b) => b.id === item.id)?.plantSlots;

                return (
                  <Card key={item.id} className={`p-3 ${isLocked ? 'opacity-60' : ''}`}>
                    <div className="flex items-center gap-3">
                      <div className="tile w-[4.75rem] h-[4.75rem]">
                      {strain ? <SeedPacket strainId={strain.id} className="w-16 h-16" /> : imageSrc ? (
                        <ImageWithFallback
                          src={imageSrc}
                          fallback={<Icon name={fallbackIcon} size="lg" />}
                          className="w-16 h-16 object-contain"
                          alt={item.name}
                        />
                      ) : (
                        <Icon name={fallbackIcon} size="lg" />
                      )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex justify-between items-start">
                          <div className="min-w-0 [overflow-wrap:anywhere]">
                            <p className="font-bold leading-tight text-surface-800 flex flex-wrap items-center gap-1">
                              {item.name}
                              {isLocked && (
                                <span className="text-xs text-red-500" title={`Доступно с ${requiredLevel} уровня`}>
                                  <Icon name="status.lock" size="sm" /> {requiredLevel}
                                </span>
                              )}
                            </p>
                            <p className="text-xs text-surface-500">
                              {item.type === 'seed' && isAutoflower !== undefined
                                ? (isAutoflower ? 'Автоцвет' : 'Фотопериодный')
                                : item.type === 'equipment'
                                  ? 'Оборудование'
                                  : item.type === 'treatment'
                                    ? 'Лечение'
                                    : ''}
                              {strain?.habit ? ` • ${HABIT_NAMES[strain.habit]}` : item.subcategory && ` • ${item.subcategory}`}
                            </p>
                            {strain && (
                              <p className="text-xs text-primary-700">
                                Растёт {formatGrowthTime(strain)}, урожай до {getHarvestReward(strain, 100, playerLevel).coins} монет{getWaves(strain.category) > 1 && `, ${getWaves(strain.category)} сбора с куста`}
                              </p>
                            )}
                            {isOutdoorOnly(strain?.category) && <p className="text-xs text-surface-500">Только для улицы и теплицы</p>}
                            {plantSlots && <p className="text-xs text-primary-700">Мест для растений: {plantSlots}</p>}
                          </div>
                          <div className="flex shrink-0 flex-col items-end gap-1.5 pl-2">
                            <span className="text-sm font-bold tabular-nums whitespace-nowrap text-surface-800">
                              <Icon name="common.coins" size="sm" /> {formatCoins(item.price)}
                            </span>
                            <Button
                              size="sm"
                              variant={isLocked ? 'outline' : 'primary'}
                              onClick={() => handleBuy(item)}
                              disabled={isLocked}
                            >
                              {isLocked ? <Icon name="status.lock" size="sm" /> : 'Купить'}
                            </Button>
                          </div>
                        </div>
                      </div>
                    </div>

                    {strain && <StrainBadges strain={strain} />}
                    {item.type === 'equipment' && <CompareLine itemId={item.id} />}

                    <div className="mt-2 flex justify-end">
                      <button
                        onClick={() => toggleExpand(item.id)}
                        className="text-sm text-info hover:text-info/80 flex items-center gap-1"
                      >
                        <Icon name="common.info" size="sm" />
                        <span>{isExpanded ? 'Скрыть детали' : 'Показать детали'}</span>
                      </button>
                    </div>

                    {isExpanded && (
                      <div className="mt-2 p-3 bg-surface-50 dark:bg-surface-700 rounded-xl text-xs space-y-1">
                        <p className="font-medium text-surface-700">Описание</p>
                        <p className="text-surface-600">{item.description}</p>
                        {isLocked && (
                          <p className="text-red-500">Доступно с {requiredLevel} уровня</p>
                        )}
                        {strain && <StrainTraits strain={strain} />}
                        {item.type === 'seed' && idealConditions && (
                          <>
                            <p className="font-medium text-surface-700 mt-1">Идеальные условия</p>
                            <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-surface-600">
                              <span>Температура: {idealConditions.tempMin}–{idealConditions.tempMax}°C</span>
                              <span>Влажность: {idealConditions.humidityMin}–{idealConditions.humidityMax}%</span>
                              <span>CO₂: {idealConditions.co2Min}–{idealConditions.co2Max} ppm</span>
                              <span>NPK: {idealConditions.npk.n}:{idealConditions.npk.p}:{idealConditions.npk.k}</span>
                              <span>Фотопериод VEG: {idealConditions.photoperiodVeg} ч</span>
                              <span>Фотопериод FLOWER: {idealConditions.photoperiodFlower} ч</span>
                              {isAutoflower !== undefined && (
                                <span className="col-span-2">
                                  {isAutoflower ? 'Автоцвет: цветёт автоматически' : 'Фотопериодный: требует 12/12 для цветения'}
                                </span>
                              )}
                              {thcContent && (
                                <span className="col-span-2">THC: {thcContent}</span>
                              )}
                            </div>
                          </>
                        )}
                        {item.type === 'equipment' && item.equipmentData && (
                          <dl className="pt-1 space-y-1">
                            {getEquipmentSpecs(item.equipmentData).map(({ label, value }) => (
                              <div key={label} className="flex justify-between gap-3">
                                <dt className="text-surface-600">{label}</dt>
                                <dd className="font-bold text-surface-800">{value}</dd>
                              </div>
                            ))}
                          </dl>
                        )}
                      </div>
                    )}
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      </div>
      {choiceItem && <BuyChoice itemId={choiceItem.id} price={choiceItem.price} onBuy={(isEquip) => handleBuy(choiceItem, isEquip)} onClose={() => setChoiceItem(null)} />}
      <TabBar />
    </div>
  );
};