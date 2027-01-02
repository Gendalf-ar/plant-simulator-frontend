import { useGameStore } from '../store/gameStore';
import { usePlantStore } from '../store/plantStore';
import { useCloudStore } from '../store/cloudStore';
import { EQUIPMENT_SHOP } from '../config/equipment';
import { findStrain } from '../config/seeds/registry';
import { SEASON_NAMES } from '../data/seasons';
import { getStageLabel } from '../data/stageLabels';

const SECTIONS: Record<string, string> = {
  '/': 'Сад', '/lab': 'Лаборатория', '/shop': 'Магазин', '/inventory': 'Инвентарь', '/settings': 'Настройки', '/rewards': 'Награды', '/profile': 'Профиль',
  '/workshop': 'Мастерская', '/kitchen': 'Кухня', '/trees': 'Зимний сад', '/album': 'Альбом', '/decor': 'Украшения', '/mastery': 'Мастерство', '/games': 'Мини-игры',
  '/event': 'Событие недели', '/friends': 'Сад друга', '/seeds': 'Свои сорта', '/contest': 'Турнир', '/help': 'Как играть',
  '/market': 'Барахолка', '/rarity': 'Лавка редкостей', '/soil': 'Смесь земли', '/wheel': 'Колесо удачи',
};
export const SECTION_NAMES = [...Object.values(SECTIONS), 'Игра не открывается', 'Другое'];

/** Отсюда на страницу отчёта и заходят, поэтому ошибка почти всегда не здесь */
const SKIPPED = ['/profile', '/report'];
const MAX_ERROR = 200;
const MAX_PLANTS = 6;

let lastSection = SECTIONS['/'];
let lastError: string | null = null;

/** Запоминает, где игрок был до страницы отчёта */
export const noteSection = (path: string) => {
  const root = `/${path.split('/')[1]}`;
  if (!SKIPPED.includes(root) && SECTIONS[root]) lastSection = SECTIONS[root];
};
export const getLastSection = () => lastSection;

/** Сбои программы игрок не видит, но в отчёте они полезнее всего */
export const watchErrors = () => {
  const note = (reason: unknown) => { lastError = String(reason instanceof Error ? reason.message : reason).slice(0, MAX_ERROR); };
  window.addEventListener('error', (event) => note(event.error ?? event.message));
  window.addEventListener('unhandledrejection', (event) => note(event.reason));
};

const getDevice = (): string => {
  const app = (window as unknown as { Telegram?: { WebApp?: { platform?: string; version?: string } } }).Telegram?.WebApp;
  const system = navigator.userAgent.match(/\(([^)]+)\)/)?.[1] ?? 'неизвестно';
  const telegram = app?.version ? `, Telegram ${app.platform} ${app.version}` : '';
  return `${system}${telegram}, экран ${window.innerWidth}×${window.innerHeight}`;
};

const describePlants = (): string => {
  const { plants } = usePlantStore.getState();
  if (plants.length === 0) return 'нет';
  const list = plants.slice(0, MAX_PLANTS).map((p) => `${findStrain(p.strainId)?.name ?? p.strainId} (${getStageLabel(p.stage, p.variety).toLowerCase()}, здоровье ${Math.round(p.health)}%)`);
  return `${list.join(', ')}${plants.length > MAX_PLANTS ? ` и ещё ${plants.length - MAX_PLANTS}` : ''}`;
};

/** Состояние игры для отчёта. Имени и номера игрока здесь нет */
export const describeGame = (): string => {
  const { gardenPlaces, gardenNow, profile, betaMode, devMode, season, day, selectedEquipment: eq, climate } = useGameStore.getState();
  const box = EQUIPMENT_SHOP.boxes.find((b) => b.id === eq.boxId)?.name ?? 'нет';
  const light = EQUIPMENT_SHOP.lights.find((l) => l.id === eq.lightId)?.name ?? 'нет';
  return [
    `Версия: ${typeof __BUILD__ === 'undefined' ? 'для разработки' : __BUILD__}`,
    `${gardenPlaces ? `Садов два, игрок в ${gardenNow}-м. ` : ''}Сад: ${betaMode ? 'пробный' : devMode ? 'разработчика' : 'обычный'}, уровень ${profile.level}, ${SEASON_NAMES[season].toLowerCase()}, день ${day}`,
    `Место: ${box}, лампа: ${light}`,
    `Климат: ${climate.temperature.toFixed(1)} °C, ${Math.round(climate.humidity)}%, CO₂ ${Math.round(climate.co2)} ppm`,
    `Растения: ${describePlants()}`,
    `Связь с сервером: ${useCloudStore.getState().status}`,
    `Устройство: ${getDevice()}`,
    ...(lastError ? [`Сбой: ${lastError}`] : []),
  ].join('\n');
};

export const createReport = (section: string, text: string): string =>
  `#ошибка ${section}\n${text.trim()}\n\n${describeGame()}`;
