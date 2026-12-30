import { SEED_STRAINS } from '../config/seeds';
import { EQUIPMENT_SHOP } from '../config/equipment';
import type { ShopItem, ShopItemType } from '../types/shop';
import { PlantVariety } from '../types/plant';
import type { IconName } from '../config/icons';

// Маппинг категорий семян в читаемые названия
const categoryNames: Record<PlantVariety, string> = {
  [PlantVariety.TOMATO]: 'Томаты',
  [PlantVariety.PEPPER]: 'Перцы',
  [PlantVariety.CUCUMBER]: 'Огурцы',
  [PlantVariety.WEED]: 'Канна',
  [PlantVariety.CACTUS]: 'Кактусы',
  [PlantVariety.STRAWBERRY]: 'Клубника',
  [PlantVariety.BASIL]: 'Базилик',
  [PlantVariety.MINT]: 'Мята',
  [PlantVariety.SUNFLOWER]: 'Подсолнухи',
};

export const varietyMeta: Record<PlantVariety, { iconKey: IconName; color: string }> = {
  [PlantVariety.TOMATO]: { iconKey: 'seed.tomato', color: 'bg-red-100' },
  [PlantVariety.PEPPER]: { iconKey: 'seed.pepper', color: 'bg-orange-100' },
  [PlantVariety.CUCUMBER]: { iconKey: 'seed.cucumber', color: 'bg-green-100' },
  [PlantVariety.WEED]: { iconKey: 'seed.weed', color: 'bg-purple-100' },
  [PlantVariety.CACTUS]: { iconKey: 'seed.cactus', color: 'bg-yellow-100' },
  [PlantVariety.STRAWBERRY]: { iconKey: 'seed.strawberry', color: 'bg-red-100' },
  [PlantVariety.BASIL]: { iconKey: 'seed.basil', color: 'bg-green-100' },
  [PlantVariety.MINT]: { iconKey: 'seed.mint', color: 'bg-green-100' },
  [PlantVariety.SUNFLOWER]: { iconKey: 'seed.sunflower', color: 'bg-yellow-100' },
};

const equipmentCategories = [
  { key: 'pots', label: 'Горшки', iconKey: 'equipment.pot' as IconName, color: 'bg-blue-100' },
  { key: 'hydroSystems', label: 'Гидропоника', iconKey: 'status.water' as IconName, color: 'bg-sky-100' },
  { key: 'hydroParts', label: 'Детали для гидропоники', iconKey: 'equipment.substrate' as IconName, color: 'bg-cyan-100' },
  { key: 'lights', label: 'Освещение', iconKey: 'equipment.light' as IconName, color: 'bg-yellow-50' },
  { key: 'substrates', label: 'Субстраты', iconKey: 'equipment.substrate' as IconName, color: 'bg-amber-100' },
  { key: 'boxes', label: 'Боксы', iconKey: 'equipment.box' as IconName, color: 'bg-gray-100' },
  { key: 'ventilations', label: 'Вентиляция', iconKey: 'equipment.ventilation' as IconName, color: 'bg-cyan-100' },
  { key: 'treatments', label: 'Лечение', iconKey: 'equipment.treatment' as IconName, color: 'bg-pink-100' },
  { key: 'automations', label: 'Автоматизация', iconKey: 'equipment.automation' as IconName, color: 'bg-indigo-100' },
  { key: 'coolers', label: 'Кондиционеры', iconKey: 'equipment.cooler' as IconName, color: 'bg-sky-100' },
  { key: 'heaters', label: 'Обогреватели', iconKey: 'equipment.heater' as IconName, color: 'bg-orange-100' },
  { key: 'co2Generators', label: 'CO₂-генераторы', iconKey: 'equipment.co2' as IconName, color: 'bg-lime-100' },
  { key: 'timers', label: 'Таймеры', iconKey: 'equipment.timer' as IconName, color: 'bg-stone-100' },
  { key: 'sensors', label: 'Датчики', iconKey: 'equipment.sensor' as IconName, color: 'bg-teal-100' },
  { key: 'climateControllers', label: 'Климат-контроль', iconKey: 'equipment.climate' as IconName, color: 'bg-emerald-100' },
  { key: 'humidifiers', label: 'Увлажнители', iconKey: 'equipment.humidifier' as IconName, color: 'bg-blue-50' },
  { key: 'variableExhausts', label: 'Регулируемые вытяжки', iconKey: 'equipment.variableExhaust' as IconName, color: 'bg-violet-100' },
  { key: 'carbonFilters', label: 'Угольные фильтры', iconKey: 'equipment.filter' as IconName, color: 'bg-slate-100' },
  { key: 'fertilizers', label: 'Удобрения', iconKey: 'action.fertilize' as IconName, color: 'bg-green-100' },
  { key: 'boosters', label: 'Особые удобрения', iconKey: 'action.fertilize' as IconName, color: 'bg-violet-100' },
  { key: 'phAdjusters', label: 'PH-регуляторы', iconKey: 'status.nutrition' as IconName, color: 'bg-purple-100' },
  { key: 'phMeters', label: 'PH-метры', iconKey: 'equipment.sensor' as IconName, color: 'bg-indigo-100' },
  { key: 'tdsMeters', label: 'TDS-метры', iconKey: 'equipment.sensor' as IconName, color: 'bg-blue-200' },
  // 🔥 НОВЫЕ КАТЕГОРИИ
  { key: 'autoPHMeters', label: 'PH-датчики авто', iconKey: 'equipment.sensor' as IconName, color: 'bg-indigo-200' },
  { key: 'autoTDSMeters', label: 'TDS-датчики авто', iconKey: 'equipment.sensor' as IconName, color: 'bg-blue-300' },
  { key: 'dryingRacks', label: 'Сушка', iconKey: 'action.harvest' as IconName, color: 'bg-lime-100' },
  { key: 'presses', label: 'Прессы для розина', iconKey: 'ui.settings' as IconName, color: 'bg-emerald-100' },
  { key: 'pressSupplies', label: 'Бумага и мешки', iconKey: 'ui.inventory' as IconName, color: 'bg-amber-100' },
  { key: 'freezers', label: 'Морозилки', iconKey: 'ui.settings' as IconName, color: 'bg-cyan-100' },
  { key: 'extraction', label: 'Сифт и бабл хэш', iconKey: 'ui.settings' as IconName, color: 'bg-sky-100' },
  { key: 'kitchen', label: 'Кухня', iconKey: 'ui.settings' as IconName, color: 'bg-orange-100' },
];

function seedToShopItem(seed: typeof SEED_STRAINS[0]): ShopItem {
  return {
    id: seed.id,
    name: seed.name,
    description: seed.description,
    price: seed.price,
    type: 'seed',
    category: categoryNames[seed.category] || seed.category,
    subcategory: seed.isAutoflower !== undefined 
      ? (seed.isAutoflower ? 'Автоцвет' : 'Фотопериод') 
      : undefined,
    strainData: seed,
    meta: {
      thcContent: seed.thcContent,
      isAutoflower: seed.isAutoflower,
      idealConditions: seed.idealConditions,
      requiredLevel: seed.requiredLevel,
    },
  };
}

function equipmentToShopItem(item: any, categoryLabel: string): ShopItem {
  const isTreatment = categoryLabel === 'Лечение';
  return {
    id: item.id,
    name: item.name,
    description: item.description || `${categoryLabel}: ${item.name}`,
    price: item.price,
    type: isTreatment ? 'treatment' : 'equipment',
    category: categoryLabel,
    subcategory: isTreatment ? (item.type === 'helper' ? 'Помощник' : 'Средство') : item.type || undefined,
    equipmentData: item,
    meta: {
      requiredLevel: item.requiredLevel,
    },
  };
}

let cachedItems: ShopItem[] | null = null;

function getAllShopItems(): ShopItem[] {
  if (cachedItems) return cachedItems;

  const items: ShopItem[] = [];

  for (const seed of SEED_STRAINS) {
    items.push(seedToShopItem(seed));
  }

  for (const cat of equipmentCategories) {
    const list = EQUIPMENT_SHOP[cat.key as keyof typeof EQUIPMENT_SHOP];
    if (!list) continue;
    for (const item of list) {
      items.push(equipmentToShopItem(item, cat.label));
    }
  }

  cachedItems = items;
  return items;
}

export const shopService = {
  getAllItems: (): ShopItem[] => getAllShopItems(),

  getById: (id: string): ShopItem | undefined => {
    return getAllShopItems().find(item => item.id === id);
  },

  getSeedVarieties: () => {
    return Object.values(PlantVariety).map((variety) => ({
      key: variety,
      label: categoryNames[variety],
      iconKey: varietyMeta[variety].iconKey,
      color: varietyMeta[variety].color,
    }));
  },

  getEquipmentCategories: () => {
    return equipmentCategories.map((cat) => ({
      key: cat.key,
      label: cat.label,
      iconKey: cat.iconKey,
      color: cat.color,
    }));
  },

  getSeedsByVariety: (variety: PlantVariety): ShopItem[] => {
    const categoryLabel = categoryNames[variety];
    const growth = (item: ShopItem) => SEED_STRAINS.find((s) => s.id === item.id)?.growthMinutes ?? 0;
    return getAllShopItems()
      .filter(item => item.type === 'seed' && item.category === categoryLabel)
      .sort((a, b) => (a.meta?.requiredLevel ?? 1) - (b.meta?.requiredLevel ?? 1) || growth(a) - growth(b));
  },

  getByCategory: (category: string): ShopItem[] => {
    return getAllShopItems().filter(item => item.category === category && !(item.equipmentData && 'retired' in item.equipmentData));
  },

  getByType: (type: ShopItemType): ShopItem[] => {
    return getAllShopItems().filter(item => item.type === type);
  },

  getSubcategories: (category: string): string[] => {
    const items = getAllShopItems().filter(item => item.category === category);
    const subs = new Set(items.map(item => item.subcategory).filter(Boolean) as string[]);
    return Array.from(subs).sort();
  },

  search: (query: string): ShopItem[] => {
    const lower = query.toLowerCase();
    return getAllShopItems().filter(item =>
      item.name.toLowerCase().includes(lower) ||
      item.description.toLowerCase().includes(lower)
    );
  },

  invalidateCache: () => {
    cachedItems = null;
  },
};