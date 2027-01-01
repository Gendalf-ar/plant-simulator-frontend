// src/config/icons.ts

export type IconName =
  // Навигация
  | 'nav.garden'
  | 'nav.shop'
  | 'nav.lab'
  | 'nav.inventory'
  | 'nav.settings'
  | 'nav.rewards'
  | 'nav.profile'
  // Общие действия
  | 'common.back'
  | 'common.coins'
  | 'common.token'
  | 'common.info'
  | 'common.success'
  | 'common.error'
  // Семена (виды)
  | 'seed.tomato'
  | 'seed.pepper'
  | 'seed.cucumber'
  | 'seed.weed'
  | 'seed.cactus'
  | 'seed.strawberry'
  | 'seed.basil'
  | 'seed.mint'
  | 'seed.sunflower'
  // Стадии растений
  | 'plant.seed'
  | 'plant.sprout'
  | 'plant.young'
  | 'plant.mature'
  | 'plant.flowering'
  | 'plant.fruiting'
  // Оборудование (категории)
  | 'equipment.pot'
  | 'equipment.light'
  | 'equipment.substrate'
  | 'equipment.box'
  | 'equipment.ventilation'
  | 'equipment.fan'
  | 'equipment.treatment'
  | 'equipment.automation'
  | 'equipment.cooler'
  | 'equipment.heater'
  | 'equipment.co2'
  | 'equipment.timer'
  | 'equipment.sensor'
  | 'equipment.climate'
  | 'equipment.humidifier'
  | 'equipment.variableExhaust'
  | 'equipment.filter'
  // Статусы и UI
  | 'status.health'
  | 'status.water'
  | 'status.nutrition'
  | 'status.quality'
  | 'status.cup'
  | 'status.wheel'
  | 'status.album'
  | 'action.press'
  | 'ui.kitchen'
  | 'status.streak'
  | 'status.calendar'
  | 'status.quest'
  | 'status.disease'
  | 'status.pest'
  | 'status.healthy'
  | 'status.critical'
  | 'status.lock'
  // Времена года
  | 'season.spring'
  | 'season.summer'
  | 'season.autumn'
  | 'season.winter'
  // Погода
  | 'weather.sunny'
  | 'weather.cloudy'
  | 'weather.rain'
  | 'weather.heat'
  | 'weather.fog'
  | 'weather.snow'
  | 'weather.frost'
  | 'weather.wind'
  // Действия
  | 'action.water'
  | 'action.fertilize'
  | 'action.harvest'
  | 'action.treat'
  | 'action.remove'
  // Прочее
  | 'ui.shop'
  | 'ui.market'
  | 'ui.garden'
  | 'ui.rewards'
  | 'ui.inventory'
  | 'ui.settings';

// Реестр иконок: ключ → путь к файлу
export const ICONS: Record<IconName, string> = {
  'nav.garden': '/icons/ui/garden.svg',
  'nav.shop': '/icons/ui/shop.svg',
  'nav.lab': '/icons/ui/lab.svg',
  'nav.inventory': '/icons/ui/inventory.svg',
  'nav.settings': '/icons/ui/settings.svg',
  'nav.rewards': '/icons/ui/rewards.svg',
  'nav.profile': '/icons/ui/profile.svg',

  'common.back': '/icons/common/back.svg',
  'common.coins': '/icons/common/coins.svg',
  'common.token': '/icons/common/token.svg',
  'common.info': '/icons/common/info.svg',
  'common.success': '/icons/common/success.svg',
  'common.error': '/icons/common/error.svg',

  'seed.tomato': '/icons/seeds/tomato.svg',
  'seed.pepper': '/icons/seeds/pepper.svg',
  'seed.cucumber': '/icons/seeds/cucumber.svg',
  'seed.weed': '/icons/seeds/weed.svg',
  'seed.cactus': '/icons/seeds/cactus.svg',
  'seed.strawberry': '/icons/seeds/strawberry.svg',
  'seed.basil': '/icons/seeds/basil.svg',
  'seed.mint': '/icons/seeds/mint.svg',
  'seed.sunflower': '/icons/seeds/sunflower.svg',

  'plant.seed': '/icons/plants/seed.svg',
  'plant.sprout': '/icons/plants/sprout.svg',
  'plant.young': '/icons/plants/young.svg',
  'plant.mature': '/icons/plants/mature.svg',
  'plant.flowering': '/icons/plants/flowering.svg',
  'plant.fruiting': '/icons/plants/fruiting.svg',

  'equipment.pot': '/icons/equipment/pot.svg',
  'equipment.light': '/icons/equipment/light.svg',
  'equipment.substrate': '/icons/equipment/substrate.svg',
  'equipment.box': '/icons/equipment/box.svg',
  'equipment.ventilation': '/icons/equipment/ventilation.svg',
  'equipment.fan': '/icons/equipment/fan.svg',
  'equipment.treatment': '/icons/equipment/treatment.svg',
  'equipment.automation': '/icons/equipment/automation.svg',
  'equipment.cooler': '/icons/equipment/cooler.svg',
  'equipment.heater': '/icons/equipment/heater.svg',
  'equipment.co2': '/icons/equipment/co2.svg',
  'equipment.timer': '/icons/equipment/timer.svg',
  'equipment.sensor': '/icons/equipment/sensor.svg',
  'equipment.climate': '/icons/equipment/climate.svg',
  'equipment.humidifier': '/icons/equipment/humidifier.svg',
  'equipment.variableExhaust': '/icons/equipment/variable-exhaust.svg',
  'equipment.filter': '/icons/equipment/filter.svg',

  'status.health': '/icons/status/health.svg',
  'status.water': '/icons/status/water.svg',
  'status.nutrition': '/icons/status/nutrition.svg',
  'status.quality': '/icons/status/quality.svg',
  'status.cup': '/icons/status/cup.svg',
  'status.wheel': '/icons/status/wheel.svg',
  'status.album': '/icons/status/album.svg',
  'action.press': '/images/equipment/real/press-neo.webp',
  'ui.kitchen': '/images/equipment/real/kitchen-stove.webp',
  'status.streak': '/icons/status/streak.svg',
  'status.calendar': '/icons/status/calendar.svg',
  'status.quest': '/icons/status/quest.svg',
  'status.disease': '/icons/status/disease.svg',
  'status.pest': '/icons/status/pest.svg',
  'status.healthy': '/icons/status/healthy.svg',
  'status.critical': '/icons/status/critical.svg',
  'status.lock': '/icons/status/lock.svg',

  'season.spring': '/icons/season/spring.svg',
  'season.summer': '/icons/season/summer.svg',
  'season.autumn': '/icons/season/autumn.svg',
  'season.winter': '/icons/season/winter.svg',
  'weather.sunny': '/icons/weather/sunny.svg',
  'weather.cloudy': '/icons/weather/cloudy.svg',
  'weather.rain': '/icons/weather/rain.svg',
  'weather.heat': '/icons/weather/heat.svg',
  'weather.fog': '/icons/weather/fog.svg',
  'weather.snow': '/icons/weather/snow.svg',
  'weather.frost': '/icons/weather/frost.svg',
  'weather.wind': '/icons/weather/wind.svg',

  'action.water': '/icons/action/water.svg',
  'action.fertilize': '/icons/action/fertilize.svg',
  'action.harvest': '/icons/action/harvest.svg',
  'action.treat': '/icons/action/treat.svg',
  'action.remove': '/icons/action/remove.svg',

  'ui.shop': '/icons/ui/shop.svg',
  'ui.market': '/icons/ui/market.svg',
  'ui.garden': '/icons/ui/garden.svg',
  'ui.rewards': '/icons/ui/rewards.svg',
  'ui.inventory': '/icons/ui/inventory.svg',
  'ui.settings': '/icons/ui/settings.svg',
};

// Эмодзи на случай, если картинка не загрузилась
export const EMOJI_FALLBACK: Record<IconName, string> = {
  'nav.garden': '🌱',
  'nav.shop': '🛒',
  'nav.lab': '🧪',
  'nav.inventory': '🎒',
  'nav.settings': '⚙️',
  'nav.rewards': '🎁',
  'nav.profile': '👤',

  'common.back': '←',
  'common.coins': '💰',
  'common.token': '🎟️',
  'common.info': 'ℹ️',
  'common.success': '✅',
  'common.error': '❌',

  'seed.tomato': '🍅',
  'seed.pepper': '🌶️',
  'seed.cucumber': '🥒',
  'seed.weed': '🌿',
  'seed.cactus': '🌵',
  'seed.strawberry': '🍓',
  'seed.basil': '🌿',
  'seed.mint': '🍃',
  'seed.sunflower': '🌻',

  'plant.seed': '🌱',
  'plant.sprout': '🌱',
  'plant.young': '🌿',
  'plant.mature': '🌳',
  'plant.flowering': '🌸',
  'plant.fruiting': '🍎',

  'equipment.pot': '🪴',
  'equipment.light': '💡',
  'equipment.substrate': '🌍',
  'equipment.box': '📦',
  'equipment.ventilation': '🌀',
  'equipment.fan': '🌀',
  'equipment.treatment': '💊',
  'equipment.automation': '🤖',
  'equipment.cooler': '❄️',
  'equipment.heater': '🔥',
  'equipment.co2': '🧪',
  'equipment.timer': '⏱️',
  'equipment.sensor': '📡',
  'equipment.climate': '🌡️',
  'equipment.humidifier': '💧',
  'equipment.variableExhaust': '🌀',
  'equipment.filter': '🛢️',

  'status.health': '❤️',
  'status.water': '💧',
  'status.nutrition': '🧪',
  'status.quality': '⭐',
  'status.cup': '🏆',
  'status.wheel': '🎡',
  'status.album': '📗',
  'action.press': '🍯',
  'ui.kitchen': '🍲',
  'status.streak': '🔥',
  'status.calendar': '📅',
  'status.quest': '📋',
  'status.disease': '⚠️',
  'status.pest': '🐛',
  'status.healthy': '🌿',
  'status.critical': '⚠️',
  'status.lock': '🔒',

  'season.spring': '🌸',
  'season.summer': '☀️',
  'season.autumn': '🍂',
  'season.winter': '❄️',
  'weather.sunny': '☀️',
  'weather.cloudy': '☁️',
  'weather.rain': '🌧️',
  'weather.heat': '🔥',
  'weather.fog': '🌫️',
  'weather.snow': '🌨️',
  'weather.frost': '🥶',
  'weather.wind': '💨',

  'action.water': '💧',
  'action.fertilize': '🧪',
  'action.harvest': '🌾',
  'action.treat': '💊',
  'action.remove': '🗑️',

  'ui.shop': '🛒',
  'ui.market': '🏪',
  'ui.garden': '🌱',
  'ui.rewards': '🎁',
  'ui.inventory': '🎒',
  'ui.settings': '⚙️',
};

// Маппинг для обратной совместимости с категориями из shopService
export const CATEGORY_ICON_KEY: Record<string, IconName> = {
  'Томаты': 'seed.tomato',
  'Перцы': 'seed.pepper',
  'Огурцы': 'seed.cucumber',
  'Канна': 'seed.weed',
  'Кактусы': 'seed.cactus',
  'Клубника': 'seed.strawberry',
  'Базилик': 'seed.basil',
  'Мята': 'seed.mint',
  'Подсолнухи': 'seed.sunflower',
  'Горшки': 'equipment.pot',
  'Освещение': 'equipment.light',
  'Субстраты': 'equipment.substrate',
  'Боксы': 'equipment.box',
  'Вентиляция': 'equipment.ventilation',
  'Вентилятор': 'equipment.fan',
  'Лечение': 'equipment.treatment',
  'Автоматизация': 'equipment.automation',
  'Кондиционеры': 'equipment.cooler',
  'Обогреватели': 'equipment.heater',
  'CO₂-генераторы': 'equipment.co2',
  'Таймеры': 'equipment.timer',
  'Датчики': 'equipment.sensor',
  'Климат-контроль': 'equipment.climate',
  'Увлажнители': 'equipment.humidifier',
  'Регулируемые вытяжки': 'equipment.variableExhaust',
  'Угольные фильтры': 'equipment.filter',
};