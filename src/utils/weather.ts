import type { Season } from '../types/game';
import type { IconName } from '../config/icons';
import type { SeedStrain } from '../config/seeds/types';
import { isInSeason, SEASON_DAYS, SEASONS } from '../data/seasons';
import type { PlantVariety } from '../types/plant';
import { DAY_DURATION_SECONDS } from './constants';

export const DAY_MINUTES = DAY_DURATION_SECONDS / 60;

export type WeatherKind = 'sunny' | 'cloudy' | 'rain' | 'heat' | 'fog' | 'snow' | 'frost';

export interface Weather {
  kind: WeatherKind;
  name: string;
  icon: IconName;
  /** Сдвиг температуры снаружи, °C */
  temperature: number;
  /** Влажность воздуха снаружи, % */
  humidity: number;
  hint: string;
}

const WEATHER: Record<WeatherKind, Omit<Weather, 'kind'>> = {
  sunny: { name: 'Солнечно', icon: 'weather.sunny', temperature: 1, humidity: 55, hint: 'Обычный день, земля сохнет чуть быстрее' },
  cloudy: { name: 'Облачно', icon: 'weather.cloudy', temperature: -0.5, humidity: 62, hint: 'Спокойный день, растениям хорошо' },
  rain: { name: 'Дождь', icon: 'weather.rain', temperature: -2, humidity: 75, hint: 'Земля сохнет вдвое медленнее, воздух сырой' },
  heat: { name: 'Жара', icon: 'weather.heat', temperature: 4, humidity: 40, hint: 'Земля сохнет намного быстрее, следите за поливом' },
  fog: { name: 'Туман', icon: 'weather.fog', temperature: -1, humidity: 75, hint: 'Воздух сырой, поливать можно реже' },
  snow: { name: 'Снег', icon: 'weather.snow', temperature: -1.5, humidity: 60, hint: 'Морозно, снег ложится на крышу теплицы' },
  frost: { name: 'Мороз', icon: 'weather.frost', temperature: -3, humidity: 45, hint: 'Самый холодный день. Проверьте обогреватель в теплице' },
};

// Чем чаще вид погоды повторяется в списке, тем он вероятнее
const CHANCES: Record<Season, WeatherKind[]> = {
  spring: ['sunny', 'sunny', 'cloudy', 'cloudy', 'rain', 'rain', 'fog'],
  summer: ['sunny', 'sunny', 'sunny', 'cloudy', 'rain', 'heat', 'heat'],
  autumn: ['sunny', 'cloudy', 'cloudy', 'rain', 'rain', 'fog', 'fog'],
  winter: ['sunny', 'cloudy', 'cloudy', 'snow', 'snow', 'snow', 'frost'],
};

/** Погода зависит только от дня, поэтому прогноз на завтра всегда точный */
export const getWeather = (season: Season, day: number): Weather => {
  const list = CHANCES[season];
  const random = (((Math.sin(day * 127.1 + 11.7) * 43758.5453) % 1) + 1) % 1;
  const kind = list[Math.floor(random * list.length)];
  return { kind, ...WEATHER[kind] };
};

export const getSeasonAfter = (season: Season, day: number, days: number): Season => {
  const changes = Math.floor((day + days) / SEASON_DAYS) - Math.floor(day / SEASON_DAYS);
  return SEASONS[(SEASONS.indexOf(season) + changes) % SEASONS.length];
};

export const getTomorrowWeather = (season: Season, day: number): Weather =>
  getWeather(getSeasonAfter(season, day, 1), day + 1);

/** Сколько игровых дней осталось до смены сезона */
export const getDaysToNextSeason = (day: number): number => SEASON_DAYS - (day % SEASON_DAYS);

/** Через сколько минут этот урожай подорожает. 0 – уже дороже, null – не в следующем сезоне */
export const getMinutesToDemand = (season: Season, day: number, variety: PlantVariety): number | null => {
  if (isInSeason(season, variety)) return 0;
  const left = getDaysToNextSeason(day);
  return isInSeason(getSeasonAfter(season, day, left), variety) ? left * DAY_MINUTES : null;
};

/** Успеет ли посаженное сейчас семя созреть в свой сезон. Для долгих сортов не угадать: скорость роста зависит от ухода */
export const willRipenInSeason = (season: Season, day: number, { category, growthMinutes, floweringType }: SeedStrain): boolean =>
  growthMinutes <= 180 && floweringType !== 'photoperiod'
  && [0.9, 1.1].every((pace) => isInSeason(getSeasonAfter(season, day, Math.round((growthMinutes * pace) / DAY_MINUTES)), category));

/** Мороз за стеклом теплицы. В другие сезоны на улице примерно так же, как у бокса */
export const getStreetTemperature = (season: Season, day: number, hour: number): number => {
  if (season !== 'winter') return getOutdoorTemperature(season, day, hour);
  const noise = (((Math.sin(day * 1000 + hour) * 10000) % 1) + 1) % 1;
  return Math.round((-6 + 3 * Math.sin(((hour - 9) / 12) * Math.PI) + (noise - 0.5) * 4 + getWeather(season, day).temperature) * 10) / 10;
};

/** Температура вокруг бокса: зависит от сезона, времени суток и погоды */
export const getOutdoorTemperature = (season: Season, day: number, hour: number): number => {
  const baseTempMap: Record<Season, number> = {
    winter: 21,
    spring: 22.5,
    summer: 28.5,
    autumn: 25,
  };
  const baseTemp = baseTempMap[season] || 20;
  // Теплее всего в 15 часов, холоднее всего в 3 ночи
  const hourOffset = (hour - 9) / 24 * 2 * Math.PI;
  const dailyVariation = 5 * Math.sin(hourOffset);
  const seed = day * 1000 + hour;
  const rand = ((Math.sin(seed) * 10000) % 1 + 1) % 1;
  const randomOffset = (rand - 0.5) * 4;
  let temp = baseTemp + dailyVariation + randomOffset + getWeather(season, day).temperature;
  const seasonLimits: Record<Season, { min: number; max: number }> = {
    winter: { min: 16, max: 23 },
    spring: { min: 17, max: 26 },
    summer: { min: 21, max: 36 },
    autumn: { min: 18, max: 30 },
  };
  const limits = seasonLimits[season] || { min: 15, max: 35 };
  temp = Math.max(limits.min, Math.min(limits.max, temp));
  return Math.round(temp * 10) / 10;
};
