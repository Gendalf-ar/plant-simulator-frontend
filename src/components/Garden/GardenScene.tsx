// src/components/Garden/GardenScene.tsx

import { getNow } from '../../utils/clock';
import { useId } from 'react';
import { useElementRatio } from '../../hooks/useElementRatio';
import { PLANT_HEIGHT, placePlants } from '../../utils/sceneLayout';
import { BENCH_HEIGHT, getBenchCells, getHangingGear } from '../../utils/gearLayout';
import { useGameStore } from '../../store/gameStore';
import { usePlantStore } from '../../store/plantStore';
import { EQUIPMENT_SHOP } from '../../config/equipment';
import { findStrain } from '../../config/seeds/registry';
import { describeLight } from '../../utils/lighting';
import { useHour } from '../../hooks/useHour';
import { getClimateTargets, getHeaterTarget } from '../../utils/climateTargets';
import { isWintering } from '../../utils/place';
import { getWeather } from '../../utils/weather';
import { getGround, isStormOn, isThreat, STORMS } from '../../utils/storm';
import { ShelterBack, ShelterFront } from '../Storm/StormLayer';
import { getPot, mix } from '../Art/artUtils';
import { PotFigure } from '../Art/PotFigure';
import {
  Co2Figure,
  GasBagFigure,
  Co2SensorFigure,
  CoolerFigure,
  FanFigure,
  FilterFigure,
  HeaterFigure,
  HumidifierFigure,
  LampFigure,
  OutdoorUnit,
  OutdoorBackdrop,
  Precipitation,
  SensorFigure,
  TankFigure,
  TankHelper,
  LightSign,
  TimerFigure,
} from '../Art/EquipmentFigures';
import { FenceLayer, GarlandLayer, PathLayer, RugLayer, WallLayer } from '../Decor/DecorFigures';
import { LazyFigure } from '../Decor/LazyFigure';
import { TALL_FIGURES } from '../../data/decor';
import { isHoliday } from '../../data/holiday';
import type { DecorSetup } from '../../data/decor';
import type { PlantState } from '../../types/plant';
import type { GardenView } from '../../utils/gardenView';
import type { PlantNeed } from '../../utils/plantNeeds';
import type { SettingsRow } from '../../utils/settingsLink';
import { GearBench } from './GearBench';
import { GearHits } from './GearHits';
import type { GearHit } from './GearHits';
import type { BenchItem } from '../../utils/gearLayout';
import { ScenePlant } from './ScenePlant';

interface GardenSceneProps {
  onPlantClick: (index: number) => void;
  onPotClick?: (index: number) => void;
  onNeed: (plant: PlantState, need: PlantNeed) => void;
  /** Нажатие на прибор. Без него приборы не нажимаются: на примерке и в гостях настраивать нечего */
  onGear?: (row: SettingsRow) => void;
  /** Примерка украшений: другой набор и другое место вместо выбранных игроком */
  tryOn?: { decor: DecorSetup; boxId: string | null };
  /** Сад друга вместо своего */
  visit?: GardenView;
  /** Сад на весь экран. Поля – место под кнопками сверху и снизу, в точках экрана */
  full?: { top: number; bottom: number };
}

const MAX_VISIBLE = 5;
const FLOOR = 266;
/** Больше этого растения шевелить тяжело даже для хорошего телефона */
const MAX_ANIMATED = 9;
/** Высота картинки, если она не на весь экран */
const CARD_HEIGHT = 300;

const BOX_WIDTH: Record<string, number> = {
  'box-growbox-small': 186,
  'box-growbox-medium': 216,
  'box-growbox-large': 244,
  'box-growbox-xl': 270,
};

const getLampColor = (type: string, mode: string) => {
  if (type === 'hps') return '#ffc65c';
  if (type === 'fluorescent') return '#f2fbff';
  if (mode === 'veg') return '#8fb4ff';
  if (mode === 'flower') return '#ff8fb0';
  return '#e3b3ff';
};

/** Фонарь и скворечник и так высокие, а рядом с баком или баллоном места меньше */
const getFigureScale = (id: string, isCornerBusy: boolean, hasBench: boolean) => {
  const isTall = TALL_FIGURES.includes(id);
  if (hasBench) return isTall ? 0.75 : 0.95;
  return isTall ? 1.2 : isCornerBusy ? 1.25 : 1.6;
};

/** Баллон, станция и пакет разной высоты, а места в тумбе одинаковые */
const CO2_SCALE: Record<string, number> = { 'co2-bag': 0.84, 'co2-station': 0.74, 'co2-cylinder': 0.6 };

const GardenScene = ({ onPlantClick, onPotClick, onNeed, onGear, tryOn, visit, full }: GardenSceneProps) => {
  const { selectedEquipment, decor: ownDecor, climate, inventory, season, day } = { ...useGameStore(), ...visit };
  const ownStorm = useGameStore((s) => s.storm);
  const ownPlants = usePlantStore((s) => s.plants);
  const plants = visit?.plants ?? ownPlants;
  const uid = useId().replace(/\W/g, '');

  const eq = tryOn ? { ...selectedEquipment, boxId: tryOn.boxId } : selectedEquipment;
  const decor = tryOn?.decor ?? ownDecor;
  const box = EQUIPMENT_SHOP.boxes.find((b) => b.id === eq.boxId);
  const boxType = box?.type ?? 'none';
  // На примерке улица остаётся улицей: забор и дорожку в комнате не показать
  const isHome = !tryOn && isWintering(eq.boxId, season);
  const outdoor = !isHome && (boxType === 'open' || boxType === 'greenhouse');
  const hour = useHour();
  const night = hour < 6 || hour >= 21;

  // Непогода и укрытия бывают только в своём саду
  const planned = tryOn || visit ? null : ownStorm;
  const stormScene = planned && isThreat(planned.kind, getGround(eq.boxId)) ? { kind: planned.kind, isOn: isStormOn(planned, getNow()), done: planned.done } : null;
  const weather = stormScene?.isOn ? STORMS[stormScene.kind].weather : getWeather(season, day).kind;
  const falls = weather === 'rain' || weather === 'snow';
  // На примерке показываем сад таким, каким он будет и после праздника
  const isFestive = !tryOn && isHoliday();

  // Свет
  const lamp = EQUIPMENT_SHOP.lights.find((l) => l.id === eq.lightId);
  const dim = (eq.lightDimLevel ?? 100) / 100;
  const light = describeLight(eq, eq.lightDimLevel ?? 100);
  const lampOn = !!lamp && light.isOn;
  const lampColor = lamp ? getLampColor(lamp.type, eq.lightSpectrumMode ?? lamp.spectrumType) : '#ffffff';

  // Вентиляция, климат, полив
  const hasExhaust = !!eq.exhaustId || !!eq.variableExhaustId;
  const exhaustSpeed = eq.variableExhaustId && !eq.exhaustId ? (eq.exhaustCurrentPower ?? 0) / 100 : 0.8;
  const targets = getClimateTargets(eq, plants);
  const targetHumidity = targets.humidity;
  const heaterTarget = getHeaterTarget(eq, targets);
  const humidifier = inventory.find((i) => i.id === eq.humidifierId)?.equipment;
  const humidifierCapacity = humidifier && 'capacity' in humidifier ? Number(humidifier.capacity) : 3;
  const humidifierWater = eq.humidifierWater ?? 0;
  const humidifierOn = humidifierWater > 0 && (
    eq.humidifierMode === 'on'
    || (eq.humidifierMode === 'auto' && !!eq.climateControllerId && !!eq.sensorHumidityId
      && targetHumidity !== null && climate.humidity < targetHumidity)
  );
  const hasTank = !!eq.autoWaterId || !!eq.autoFertilizerId;
  const sensorLines = [
    ...(eq.sensorTempId ? [`${climate.temperature.toFixed(1)}°`] : []),
    ...(eq.sensorHumidityId ? [`${Math.round(climate.humidity)}%`] : []),
  ];

  /** Пакет висит в самом саду, а баллон и станция стоят снаружи, и газ идёт по трубке */
  const hasGasBag = eq.co2GeneratorId === 'co2-bag';
  const hasGasTank = !!eq.co2GeneratorId && !hasGasBag;
  // На весь экран всё, что стоит на полу, собрано в тумбу под садом
  const hasBench = !!full && (hasTank || !!eq.humidifierId || !!eq.heaterId || !!eq.coolerId || hasGasTank);
  const hasHanging = hasExhaust || !!eq.filterId || !!eq.fanId || !!eq.timerId || !!eq.sensorCo2Id || hasGasBag || sensorLines.length > 0;
  // На весь экран высота картинки повторяет экран, а точка экрана переводится в единицы картинки
  const [ref, ratio, pixels] = useElementRatio();
  const height = full ? Math.max(440, 400 * ratio) : CARD_HEIGHT;
  const unit = full ? 400 / pixels : 1;
  const ceiling = full ? full.top * unit + 34 : 26;
  const ground = full ? height - full.bottom * unit : 295;
  const floor = full ? ground - (hasBench ? 62 + BENCH_HEIGHT : decor.left || decor.right ? 88 : 62) : FLOOR;

  /** Насколько ниже обычного лежит пол комнаты */
  const lift = full ? ground - 295 : 0;
  const width = full ? (outdoor ? 344 : 352) : outdoor || isHome ? 270 : BOX_WIDTH[eq.boxId ?? ''] ?? 216;
  const left = 200 - width / 2;
  const right = 200 + width / 2;
  const eaves = full ? ceiling + 84 : 96;
  const roof = ceiling - 8;
  const slope = roof + (eaves - roof) * (1 - 60 / (width / 2));
  const seams = Array.from({ length: Math.floor((floor - ceiling - 57) / 50) }, (_, i) => ceiling + 58 + i * 50);

  const visible = full ? plants : plants.slice(0, MAX_VISIBLE);
  const slot = (width - 16) / Math.max(1, visible.length);
  const grid = full ? placePlants(visible.length, { left: left + 6, right: right - 6, top: boxType === 'greenhouse' ? eaves + (hasHanging ? 46 : lamp ? 14 : -6) : ceiling + (lamp || hasHanging ? 78 : 40), floor }) : null;
  const places = grid?.places ?? visible.map((_, i) => ({
    x: left + 8 + slot * (i + 0.5), floor: FLOOR - (visible.length > 3 && i % 2 ? 12 : 0), scale: Math.min(0.92, slot / 108),
  }));
  const spots = visible.map((p, i) => ({ ...places[i], isSeed: p.stage === 'seed' || p.stage === 'sprout' }));
  const hose = `M 28 222 Q 28 204 44 208 L ${left - 2} 214`;
  const backRows = grid?.rows.slice(0, -1) ?? [];
  /** Приборы под потолком на большой картинке крупнее */
  const gear = full ? 1.35 : 1;
  // Земля начинается чуть дальше заднего ряда, а холмы и небо подстраиваются под неё
  const horizon = Math.min((grid?.rows[0].floor ?? 0) - 30, height * 0.62);
  const backdrop = full ? { transform: `translate(-110 ${horizon - 238 * 1.55}) scale(1.55)`, tall: { top: 300, bottom: (height - horizon) / 1.55 } } : { transform: undefined, tall: undefined };

  // Под крышу теплицы ни снег, ни дождь не попадают
  const isGlass = boxType === 'greenhouse';
  const sheltered = `M -10 -10 H 410 V ${height + 10} H -10 Z${stormScene?.done.includes('canopy') ? ` M ${left} ${ground} V ${ceiling} H ${right} V ${ground} Z` : ''}${isGlass ? ` M ${left - 8} ${floor} V ${eaves} L 200 ${roof - 5} L ${right + 8} ${eaves} V ${floor} Z` : ''}`;
  /** Окно за растениями, когда горшки зимуют дома */
  const view = { x: full ? 62 : 112, y: ceiling + (full ? 44 : 14), width: full ? 276 : 176, height: full ? Math.min(300, (floor - ceiling) * 0.52) : 118 };

  // Под открытым небом и у окна приборы держит рама. Она не выше, чем нужно растениям
  const hasFrame = (outdoor && boxType === 'open') || isHome;
  const plantsTop = grid && grid.places.length > 0 ? grid.rows[0].floor - PLANT_HEIGHT * grid.places[0].scale : 0;
  const isGable = boxType === 'greenhouse';
  const beam = full && hasFrame ? Math.max(ceiling, plantsTop - 78) : full && isGable ? eaves : ceiling;
  /** Точка подвеса лампы. В теплице она поднята под конёк */
  const lampTop = full && isGable ? eaves - 52 : beam - 4;
  const hang = full ? getHangingGear({ left, right, beam, isGable }) : null;
  /** Петля пакета CO₂ */
  const bag = hang ? hang.gasBag : { x: left + 27, y: ceiling + 92, scale: 0.72 };
  const cells = getBenchCells(left - 10, right + 10);
  const benchTop = floor + (isGable ? 9 : 14);
  const getCell = (item: BenchItem) => { const { x, width } = cells.find((c) => c.item === item)!; return { x: x + width / 2, y: benchTop + BENCH_HEIGHT / 2, width, height: BENCH_HEIGHT }; };
  /** Дозатор и кран стоят рядом с баком */
  const helpers = [...(eq.autoWaterId === 'auto-water-mains' ? [eq.autoWaterId] : []), ...(eq.autoFertilizerId ? [eq.autoFertilizerId] : [])];

  /** На чём стоят приборы в тумбе */
  const shelf = benchTop + BENCH_HEIGHT - 9;
  const heaterOn = (eq.heaterMode ?? 'on') === 'on' && climate.temperature < heaterTarget + 0.5;
  const co2On = eq.co2Mode !== 'off' && (eq.co2Remaining ?? 0) > 0;

  /** Где на картинке нарисованы приборы */
  const hits: GearHit[] = [
    ...(lamp ? [{ row: 'light' as const, label: 'Лампа', x: 200, y: lampTop + 22 * gear, width: 112 * gear, height: 34 * gear }] : []),
    ...(hasExhaust ? [{ row: eq.variableExhaustId ? 'exhaust' as const : 'ventilation' as const, label: 'Вытяжка', ...(hang ? { x: hang.exhaust.x, y: hang.exhaust.y, width: 40, height: 44 } : { x: right - 24, y: ceiling + 14, width: 36, height: 42 }) }] : []),
    ...(eq.filterId ? [{ row: 'filter' as const, label: 'Угольный фильтр', ...(hang ? { x: hang.filter.x - 22, y: hang.filter.y, width: 40, height: 40 } : { x: right - 24, y: ceiling + 56, width: 32, height: 40 }) }] : []),
    ...(eq.fanId ? [{ row: 'ventilation' as const, label: 'Вентилятор', x: hang ? hang.fan.x : right - 19, y: hang ? hang.fan.y : 128, width: 34 * gear, height: 34 * gear }] : []),
    ...(sensorLines.length > 0 ? [{ row: 'sensors' as const, label: 'Датчики', ...(hang ? { x: hang.sensors.x, y: hang.sensors.y, width: 46, height: 44 } : { x: left + 27, y: ceiling + 17, width: 44, height: 28 }) }] : []),
    ...(eq.sensorCo2Id ? [{ row: 'sensors' as const, label: 'Датчик CO₂', x: hang ? hang.co2Sensor.x : left + 27, y: hang ? hang.co2Sensor.y : ceiling + 43, width: 46, height: 26 }] : []),
    ...(eq.timerId ? [{ row: 'timer' as const, label: 'Таймер', x: hang ? hang.timer.x : left + 27, y: hang ? hang.timer.y : ceiling + 70, width: 34, height: 36 }] : []),
    ...(eq.coolerId ? [{ row: 'cooler' as const, label: 'Кондиционер', ...(full ? getCell('cooler') : { x: 29, y: 57, width: 48, height: 24 }) }] : []),
    ...(eq.humidifierId ? [{ row: 'humidifier' as const, label: 'Увлажнитель', ...(full ? getCell('humidifier') : { x: left + 17, y: floor - 16, width: 36, height: 42 }) }] : []),
    ...(eq.heaterId ? [{ row: 'heater' as const, label: 'Обогреватель', ...(full ? getCell('heater') : { x: right - 24, y: floor - 16, width: 44, height: 46 }) }] : []),
    ...(hasTank ? [{ row: 'tank' as const, label: 'Бак', ...(full ? getCell('tank') : { x: 28, y: 258, width: 54, height: 58 }) }] : []),
    ...(eq.co2GeneratorId ? [{ row: 'co2' as const, label: 'Углекислый газ', ...(hasGasBag ? { x: bag.x, y: bag.y + 27 * bag.scale, width: 44 * bag.scale, height: 56 * bag.scale } : full ? getCell('co2') : { x: 379, y: ground - 36, width: 42, height: 58 }) }] : []),
  ];

  return (
    <div ref={ref} className={`relative w-full mx-auto overflow-hidden ${full ? 'h-full' : 'rounded-2xl shadow-card-hover ring-4 ring-white dark:ring-surface-700'}`}>
      <svg viewBox={`0 0 400 ${height}`} preserveAspectRatio="xMidYMax slice" className={`block w-full select-none ${full ? 'h-full' : 'h-auto'}`} role="group" aria-label="Сад">
        <defs>
          <clipPath id={`${uid}dry`}><path d={sheltered} clipRule="evenodd" /></clipPath>
          <linearGradient id={`${uid}light`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={lampColor} stopOpacity={0.75} />
            <stop offset="1" stopColor={lampColor} stopOpacity={0.12} />
          </linearGradient>
          <linearGradient id={`${uid}wall`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={lampOn ? mix('#d9dcec', lampColor, 0.3) : '#77809a'} />
            <stop offset="1" stopColor={lampOn ? mix('#a3a8c4', lampColor, 0.22) : '#565e76'} />
          </linearGradient>
          <linearGradient id={`${uid}room`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fdf3dd" />
            <stop offset="1" stopColor="#f3dfba" />
          </linearGradient>
          <linearGradient id={`${uid}wood`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#d9a873" />
            <stop offset="1" stopColor="#b98251" />
          </linearGradient>
          <linearGradient id={`${uid}frame`}>
            <stop offset="0" stopColor="#5d6a86" />
            <stop offset="0.5" stopColor="#434d66" />
            <stop offset="1" stopColor="#343c52" />
          </linearGradient>
        </defs>

        {/* Фон */}
        {outdoor ? (
          <>
            <g transform={backdrop.transform}><OutdoorBackdrop night={night} season={season} weather={weather} view={decor.view} tall={backdrop.tall} /></g>
            <g transform={full && `translate(0 ${horizon - 238})`} style={night ? { filter: 'brightness(0.55) saturate(0.8)' } : undefined}>
              {decor.fence && <FenceLayer id={decor.fence} />}
              {decor.path && <g transform={full && `translate(0 ${ground - 295 - (horizon - 238)})`}><PathLayer id={decor.path} /></g>}
            </g>
            {falls && (
              <g clipPath={`url(#${uid}dry)`}>
                <g transform={backdrop.transform}><Precipitation snow={weather === 'snow'} shifts={full ? [-600, -300, 0, 300] : undefined} /></g>
              </g>
            )}
          </>
        ) : (
          <g>
            <rect width={400} height={height} fill={`url(#${uid}room)`} />
            {/* Плинтус и пол у нижнего края, стена тянется до потолка */}
            {full && decor.wall && Array.from({ length: Math.ceil(lift / 236) }, (_, i) => <g key={i} transform={`translate(0 ${lift - 235 * (i + 1)})`}><WallLayer id={decor.wall!} /></g>)}
            <g transform={full && `translate(0 ${lift})`}>
            {decor.wall ? <WallLayer id={decor.wall} /> : [20, 60, 100, 140, 180, 220, 260, 300, 340, 380].map((x) => <path key={x} d={`M ${x} ${-lift} V 236`} stroke="#ecd6ab" strokeWidth={1.2} opacity={0.7} />)}
            <rect y={234} width={400} height={18} fill="#fffaf0" />
            <path d="M 0 234.6 H 400" stroke="#e0c99c" strokeWidth={1.4} />
            <rect y={251} width={400} height={49 + (height - 300 - lift)} fill={`url(#${uid}wood)`} />
            <path d="M 0 251 H 400" stroke="#8f5f36" strokeWidth={1.6} opacity={0.6} />
            <path d="M 0 266 H 400 M 0 283 H 400 M 70 251 L 58 266 M 240 251 L 247 266 M 150 266 L 138 283 M 330 266 L 342 283 M 60 283 L 46 300 M 226 283 L 230 300" stroke="#94643b" strokeWidth={1.1} opacity={0.55} />
            {decor.rug && <RugLayer id={decor.rug} />}
            </g>
            {!full && !isHome && <>
            {/* Окно с погодой, между кондиционером и баком */}
            <rect x={3} y={100} width={left - 18} height={80} rx={7} fill="#fffdf6" stroke="#c9a972" strokeWidth={1.3} />
            <svg x={8} y={105} width={left - 28} height={66} viewBox={decor.view ? '232 44 140 176' : '232 0 140 176'} preserveAspectRatio="xMidYMid slice">
              <OutdoorBackdrop night={night} season={season} weather={weather} view={decor.view} />
              {falls && <Precipitation snow={weather === 'snow'} />}
            </svg>
            <path d={`M ${8 + (left - 28) / 2} 104 V 172 M 8 137 H ${left - 20}`} stroke="#fffdf6" strokeWidth={3} />
            <rect x={0} y={173} width={left - 12} height={8} rx={3} fill="#fffaf0" stroke="#c9a972" strokeWidth={1.2} />
            </>}
          </g>
        )}

        {/* Зимой горшки с открытого грунта стоят у окна */}
        {isHome && (
          <g>
            <rect x={view.x - 9} y={view.y - 9} width={view.width + 18} height={view.height + 18} rx={8} fill="#fffdf6" stroke="#c9a972" strokeWidth={1.4} />
            <svg x={view.x} y={view.y} width={view.width} height={view.height} viewBox="70 10 260 250" preserveAspectRatio="xMidYMid slice">
              <OutdoorBackdrop night={night} season={season} weather={weather} view={decor.view} />
              {falls && <Precipitation snow={weather === 'snow'} />}
            </svg>
            <path d={`M 200 ${view.y} V ${view.y + view.height} M ${view.x} ${view.y + view.height * 0.4} H ${view.x + view.width}`} stroke="#fffdf6" strokeWidth={6} />
            <rect x={view.x - 20} y={view.y + view.height + 8} width={view.width + 40} height={11} rx={4} fill="#fffaf0" stroke="#c9a972" strokeWidth={1.3} />
          </g>
        )}

        {/* Бокс */}
        {boxType === 'growbox' && (
          <g strokeLinejoin="round">
            <ellipse cx={204} cy={floor + 17} rx={width / 2 + 28} ry={7} fill="#3b2410" opacity={0.28} />
            <path d={`M ${right + 8} ${ceiling - 12} L ${right + 22} ${ceiling - 3} V ${floor + 4} L ${right + 8} ${floor + 15} Z`} fill="#2b3245" stroke="#1f2536" strokeWidth={1.2} />
            <path d={`M ${right + 12} 60 L ${right + 18} 63 M ${right + 12} 66 L ${right + 18} 69 M ${right + 12} 72 L ${right + 18} 75`} stroke="#5d6a86" strokeWidth={1.8} strokeLinecap="round" />
            <rect x={left - 10} y={ceiling - 15} width={width + 20} height={floor - ceiling + 31} rx={13} fill={`url(#${uid}frame)`} stroke="#232a3b" strokeWidth={1.5} />
            <path d={`M ${left - 3} ${ceiling - 11.5} H ${right - 30}`} stroke="#fff" strokeWidth={1.8} strokeLinecap="round" opacity={0.4} />
            <rect x={left} y={ceiling - 5} width={width} height={floor - ceiling + 12} rx={7} fill={`url(#${uid}wall)`} stroke="#232a3b" strokeWidth={1.3} />
            {/* Отражающая плёнка на стенах */}
            <path d={`M ${left} ${ceiling} L ${left + 18} ${ceiling + 9} V ${floor - 33} L ${left} ${floor - 19} Z`} fill="#232a3b" opacity={0.2} />
            <path d={`M ${right} ${ceiling} L ${right - 18} ${ceiling + 9} V ${floor - 33} L ${right} ${floor - 19} Z`} fill="#232a3b" opacity={0.32} />
            <path d={`M ${left + 2} ${ceiling - 3} H ${right - 2} L ${right - 18} ${ceiling + 9} H ${left + 18} Z`} fill="#232a3b" opacity={0.34} />
            {[0.2, 0.4, 0.6, 0.8].map((k) => <path key={k} d={`M ${left + 18 + (width - 36) * k} ${ceiling + 9} V ${floor - 33}`} stroke="#fff" strokeWidth={1} opacity={0.22} />)}
            {seams.map((y) => <path key={y} d={`M ${left + 18} ${y} H ${right - 18}`} stroke="#fff" strokeWidth={1} opacity={0.18} />)}
            <path d={`M ${left + 1} ${floor - 19} L ${left + 18} ${floor - 33} H ${right - 18} L ${right - 1} ${floor - 19} V ${floor} Q ${right - 1} ${floor + 6} ${right - 7} ${floor + 6} H ${left + 7} Q ${left + 1} ${floor + 6} ${left + 1} ${floor} Z`} fill="#3b445b" />
            <path d={`M ${left + 18} ${floor - 33} H ${right - 18} L ${right - 3} ${floor - 20} H ${left + 3} Z`} fill="#4d5874" />
            {/* Молния и бегунок */}
            <path d={`M ${left - 5} ${ceiling} V ${floor + 4}`} stroke="#aab4c9" strokeWidth={1.5} strokeDasharray="2 2.6" />
            <path d={`M ${left - 5} 146 v 10`} stroke="#f0b33c" strokeWidth={3.4} strokeLinecap="round" />
          </g>
        )}
        {boxType === 'greenhouse' && (
          <g fill="none" strokeLinejoin="round" strokeLinecap="round">
            {/* Земля под стеклом без снега */}
            {season === 'winter' && <rect x={left - 6} y={full ? horizon : 238} width={width + 12} height={floor - (full ? horizon : 238)} fill={night ? '#4a4038' : '#8f7460'} />}
            <path d={`M ${left - 8} ${floor - 2} V ${eaves} L 200 ${roof} L ${right + 8} ${eaves} V ${floor - 2} Z`} fill="#eafaff" fillOpacity={0.36} stroke="#5c8f86" strokeWidth={6.4} />
            <path
              d={`M ${left - 8} ${floor - 2} V ${eaves} L 200 ${roof} L ${right + 8} ${eaves} V ${floor - 2} M ${left - 8} ${eaves} H ${right + 8} M 200 ${roof} V ${eaves} M ${left + 60} ${slope} V ${floor - 2} M ${right - 60} ${slope} V ${floor - 2} M ${left - 8} ${(eaves + floor) / 2} H ${right + 8}`}
              stroke="#fbfffd"
              strokeWidth={3.8}
            />
            <path d={`M ${left - 14} ${eaves} L 200 ${roof - 5} L ${right + 14} ${eaves}`} stroke="#3c7d6d" strokeWidth={7.4} />
            <path d={`M ${left - 13} ${eaves - 1.6} L 200 ${roof - 6.6} L ${right + 10} ${eaves - 3.4}`} stroke="#79c4ae" strokeWidth={2.6} />
            {season === 'winter' && (
              <path d={`M ${left - 16} ${eaves + 3} Q ${left - 22} ${eaves - 9} ${left - 4} ${eaves - 14} L 186 ${roof - 18} Q 200 ${roof - 25} 214 ${roof - 18} L ${right + 4} ${eaves - 14} Q ${right + 22} ${eaves - 9} ${right + 16} ${eaves + 3} L 200 ${roof - 3} Z`} fill={night ? '#b9c9e0' : '#fff'} stroke={night ? '#8ea3c4' : '#a9c3d8'} strokeWidth={1.6} />
            )}
            <path d={`M ${left + 10} ${eaves + 70} l 34 -40 M ${left + 25} ${eaves + 72} l 22 -26 M ${right - 46} ${eaves + 70} l 34 -40 M 150 ${eaves - 14} l 22 -20`} stroke="#fff" strokeWidth={4.4} opacity={0.75} />
            <rect x={left - 13} y={floor - 8} width={width + 26} height={17} rx={4} fill="#c98f58" stroke="#7f5228" strokeWidth={1.4} />
            <path d={`M ${left - 8} ${floor - 4} H ${right - 20}`} stroke="#f0c896" strokeWidth={2} opacity={0.8} />
            <path d={`M ${left + 50} ${floor - 7} V ${floor + 8} M ${left + 130} ${floor - 7} V ${floor + 8} M ${right - 60} ${floor - 7} V ${floor + 8}`} stroke="#7f5228" strokeWidth={1.1} opacity={0.7} />
          </g>
        )}
        {boxType === 'none' && (
          <g>
            <rect x={left} y={ceiling} width={width} height={floor - ceiling + 6} rx={10} fill="#fff" fillOpacity={0.35} stroke="#8b9a83" strokeWidth={3} strokeDasharray="9 8" />
            <text x={200} y={full ? (ceiling + floor) / 2 : 140} textAnchor="middle" fontSize={15} fontWeight={600} fill="#62705b">Здесь будет бокс</text>
          </g>
        )}

        {/* Ступени, на которых стоят задние ряды */}
        {backRows.map((row) => outdoor && boxType === 'open' ? (
          <path key={row.floor} d={`M ${left - 20} ${row.floor + 3} Q 200 ${row.floor - 9} ${right + 20} ${row.floor + 3} Q 200 ${row.floor + 15} ${left - 20} ${row.floor + 3} Z`} fill="#4a2f18" opacity={0.3} />
        ) : boxType === 'growbox' ? (
          <g key={row.floor}>
            <rect x={left + 3} y={row.floor - 9} width={width - 6} height={13} fill="#4d5874" />
            <rect x={left + 3} y={row.floor + 3} width={width - 6} height={6} rx={2} fill="#2b3245" />
            <path d={`M ${left + 5} ${row.floor + 4.4} H ${right - 5}`} stroke="#8c98b4" strokeWidth={1.2} opacity={0.7} />
          </g>
        ) : (
          <g key={row.floor} stroke="#7f5228" strokeWidth={1.2}>
            <rect x={left - 4} y={row.floor - 8} width={width + 8} height={12} fill="#d9a873" />
            <rect x={left - 4} y={row.floor + 3} width={width + 8} height={8} rx={2} fill="#b98251" />
          </g>
        ))}

        {/* Рама для лампы и приборов */}
        {hasFrame && (lamp || (full && hasHanging)) && (
          <g fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path d={`M ${left} ${floor + 5} V ${beam - 4} H ${right} V ${floor + 5} M ${left - 11} ${floor + 6} H ${left + 11} M ${right - 11} ${floor + 6} H ${right + 11} M ${left} ${beam + 18} L ${left + 22} ${beam - 4} M ${right} ${beam + 18} L ${right - 22} ${beam - 4}`} stroke="#343c52" strokeWidth={full ? 6.4 : 4.6} />
            <path d={`M ${left - 1} ${floor + 2} V ${beam - 5} H ${right - 2} M ${right - 1} ${beam} V ${floor + 2}`} stroke="#8c98b4" strokeWidth={full ? 1.8 : 1.3} />
          </g>
        )}
        {/* Трубка капельного полива вдоль рядов */}
        {full && eq.autoWaterId && (
          <g fill="none" strokeLinecap="round" strokeLinejoin="round">
            {['#2b3245', '#7d9bb0'].map((color, i) => (
              <path key={color} d={`M ${left + 5} ${benchTop + 2} V ${(grid?.rows[0].floor ?? floor) - 11} ${grid?.rows.map((row) => `M ${left + 5} ${row.floor - 11} H ${right - 6}`).join(' ')}`} stroke={color} strokeWidth={i ? 0.8 : 2.4} />
            ))}
          </g>
        )}

        {/* Лампа и луч света */}
        {lamp && (
          <>
            {lampOn && (
              <polygon
                className="art-glow"
                points={`${200 - 42 * gear},${lampTop + 4 + 30 * gear} ${200 + 42 * gear},${lampTop + 4 + 30 * gear} ${right - 4},${floor + 4} ${left + 4},${floor + 4}`}
                fill={`url(#${uid}light)`}
                opacity={0.35 + dim * 0.65}
              />
            )}
            {full && isGable && <path d={`M 200 ${roof} V ${lampTop + 6} L 176 ${lampTop + 26} M 200 ${lampTop + 6} L 224 ${lampTop + 26}`} fill="none" stroke="#67748c" strokeWidth={1.8} />}
            <g transform={`translate(200 ${lampTop}) scale(${gear})`}>
              <LampFigure id={lamp.id} on={lampOn} color={lampColor} />
            </g>
            {full && <g transform={`translate(200 ${lampTop + 11})`}><LightSign on={lampOn} /></g>}
          </>
        )}

        {/* Вентиляция */}
        {eq.filterId && (
          <g transform={hang ? `translate(${hang.filter.x} ${hang.filter.y}) rotate(90)` : `translate(${right - 24} ${ceiling + 40})`}><FilterFigure id={eq.filterId} /></g>
        )}
        {hasExhaust && (
          <g transform={hang ? `translate(${hang.exhaust.x} ${hang.exhaust.y}) scale(${hang.exhaust.scale})` : `translate(${right - 24} ${ceiling + 20})`}>
            <path d="M -8 -10 V -30 H 8 V -10" fill="#c3ccda" stroke="#67748c" strokeWidth={1.2} />
            <path d="M -8 -26 H 8 M -8 -22 H 8 M -8 -18 H 8" stroke="#67748c" strokeWidth={1.1} opacity={0.7} />
            <path d="M -4.6 -29 V -14" stroke="#fff" strokeWidth={2} opacity={0.7} />
            <FanFigure duct radius={17} speed={exhaustSpeed} />
          </g>
        )}
        {eq.fanId && (
          <g transform={hang ? `translate(${hang.fan.x} ${hang.fan.y}) scale(${hang.fan.scale})` : `translate(${right - 19} 128)`}>
            <path d={hang && isGable ? 'M 0 0 V -28' : `M 0 0 H ${hang ? 24 : 17}`} stroke="#4c5871" strokeWidth={5} strokeLinecap="round" />
            <FanFigure radius={17} speed={0.9} />
          </g>
        )}

        {sensorLines.length > 0 && (
          <g transform={hang ? `translate(${hang.sensors.x - 21 * hang.sensors.scale} ${hang.sensors.y - (sensorLines.length > 1 ? 15 : 9.5) * hang.sensors.scale}) scale(${hang.sensors.scale})` : `translate(${left + 6} ${ceiling + 4})`}><SensorFigure lines={sensorLines} /></g>
        )}
        {eq.sensorCo2Id && <g transform={hang ? `translate(${hang.co2Sensor.x} ${hang.co2Sensor.y}) scale(${hang.co2Sensor.scale})` : `translate(${left + 27} ${ceiling + 43})`}><Co2SensorFigure value={climate.co2} /></g>}
        {hasGasBag && <g transform={`translate(${bag.x} ${bag.y}) scale(${bag.scale})`}><GasBagFigure on={co2On} rope={(bag.y - beam) / bag.scale} /></g>}
        {eq.timerId && <g transform={hang ? `translate(${hang.timer.x} ${hang.timer.y}) scale(${hang.timer.scale})` : `translate(${left + 27} ${ceiling + 70})`}><TimerFigure hour={hour} on={lampOn} /></g>}

        {(decor.garland || isFestive) && <g transform={full && `translate(0 ${ceiling - 44})`}><GarlandLayer id={decor.garland ?? 'garland-newyear'} night={night} /></g>}

        {stormScene && <ShelterBack scene={stormScene} spots={spots} />}

        {/* Трубка от баллона: выходит из тумбы и поднимается по стенке */}
        {hasGasTank && (
          <g fill="none" strokeLinecap="round" strokeLinejoin="round">
            {[['#3f6b50', 4], ['#a9d8b8', 2]].map(([color, size]) => (
              <path key={color} stroke={`${color}`} strokeWidth={size}
                d={full ? `M ${getCell('co2').x + 20} ${benchTop + 8} V ${floor + 2} H ${right - 7} V ${floor - 96} q 0 -8 -8 -8 h -6` : `M 379 ${ground - 56} V 214 Q 379 204 369 204 H ${right - 8}`} />
            ))}
          </g>
        )}

        {/* Растения или пустой горшок */}
        {visible.map((plant, i) => (
          <ScenePlant
            key={plant.plantId}
            plant={plant}
            name={visit?.names[plant.plantId] ?? findStrain(plant.strainId)?.name ?? 'Растение'}
            x={places[i].x}
            floor={places[i].floor}
            scale={places[i].scale}
            top={ceiling - 2}
            isStill={visible.length > MAX_ANIMATED}
            onClick={() => onPlantClick(i)}
            onPot={onPotClick && (() => onPotClick(i))}
            onNeed={(need) => onNeed(plant, need)}
          />
        ))}
        {plants.length === 0 && eq.potId && (
          <g transform={`translate(200 ${floor - getPot(eq.potId).height * (full ? 1.8 : 1)}) scale(${full ? 1.8 : 1})`}>
            <PotFigure potId={eq.potId} substrateId={eq.substrateId} moisture={30} />
          </g>
        )}

        {stormScene && <ShelterFront scene={stormScene} spots={spots} left={left + 4} right={right - 4} top={beam - (full ? 30 : 16)} height={height} uid={uid} />}

        {/* Оборудование вокруг */}
        {hasBench && (
          <GearBench left={left - 10} right={right + 10} top={benchTop} cells={cells} isWooden={boxType !== 'growbox' && boxType !== 'none'} items={{
            tank: hasTank && (
              <>
                <g transform={`translate(${getCell('tank').x - (helpers.length > 0 ? 22 : 0)} ${shelf}) scale(0.74)`}>
                  <TankFigure level={eq.tankWater / eq.tankCapacity} hasFertilizer={eq.tankNPK.n + eq.tankNPK.p + eq.tankNPK.k > 0} />
                </g>
                {helpers.map((id, i) => <TankHelper key={id} id={id} x={getCell('tank').x + 23} y={helpers.length > 1 ? benchTop + 17 + i * 24 : benchTop + 29} size={helpers.length > 1 ? 24 : 40} />)}
              </>
            ),
            humidifier: eq.humidifierId && (
              <g transform={`translate(${getCell('humidifier').x} ${shelf}) scale(0.84)`}>
                <HumidifierFigure id={eq.humidifierId} on={humidifierOn} isInside level={Math.min(1, humidifierWater / humidifierCapacity)} />
              </g>
            ),
            heater: eq.heaterId && <g transform={`translate(${getCell('heater').x} ${shelf}) scale(0.94)`}><HeaterFigure isInside on={heaterOn} /></g>,
            cooler: eq.coolerId && <g transform={`translate(${getCell('cooler').x} ${shelf})`}><OutdoorUnit id={eq.coolerId} on={eq.coolerMode === 'on'} /></g>,
            co2: hasGasTank && eq.co2GeneratorId && <g transform={`translate(${getCell('co2').x} ${shelf}) scale(${CO2_SCALE[eq.co2GeneratorId] ?? 0.6})`}><Co2Figure isInside id={eq.co2GeneratorId} on={co2On} /></g>,
          }} />
        )}
        {!full && eq.humidifierId && (
          <g transform={`translate(${left + 17} ${floor + 4}) scale(0.85)`}>
            <HumidifierFigure id={eq.humidifierId} on={humidifierOn} level={Math.min(1, humidifierWater / humidifierCapacity)} />
          </g>
        )}
        {!full && eq.heaterId && <g transform={`translate(${right - 24} ${floor + 4})`}><HeaterFigure on={heaterOn} /></g>}
        {!full && eq.coolerId && <g transform="translate(6 44)"><CoolerFigure on={eq.coolerMode === 'on'} /></g>}
        {!full && hasTank && (
          <g>
            <path d={hose} stroke="#2a6f9f" strokeWidth={5} fill="none" strokeLinecap="round" />
            <path d={hose} stroke="#8fd3f5" strokeWidth={2.4} fill="none" strokeLinecap="round" />
            <g transform="translate(28 284)">
              <TankFigure level={eq.tankWater / eq.tankCapacity} hasFertilizer={eq.tankNPK.n + eq.tankNPK.p + eq.tankNPK.k > 0} />
            </g>
          </g>
        )}
        {!full && hasGasTank && eq.co2GeneratorId && <g transform={`translate(379 ${ground - 9})`}><Co2Figure id={eq.co2GeneratorId} on={co2On} /></g>}
        {/* Фигурки стоят на переднем плане. Перед тумбой они меньше, а на маленькой картинке отодвигаются от бака и баллона */}
        {decor.left && (
          <g transform={`translate(${!full && hasTank ? 76 : hasBench ? 34 : 44} ${ground}) scale(${getFigureScale(decor.left, hasTank, hasBench)})`} pointerEvents="none">
            <LazyFigure id={decor.left} night={night} />
          </g>
        )}
        {decor.right && (
          <g transform={`translate(${!full && hasGasTank ? 328 : hasBench ? 366 : 353} ${ground}) scale(${getFigureScale(decor.right, hasGasTank, hasBench)})`} pointerEvents="none">
            <LazyFigure id={decor.right} night={night} />
          </g>
        )}
        {onGear && <GearHits hits={hits} onGear={onGear} />}
      </svg>

      {plants.length > visible.length && (
        <div className="absolute top-2 left-2 bg-black/60 text-white text-xs px-2 py-1 rounded-full pointer-events-none">
          ещё {plants.length - visible.length}
        </div>
      )}
    </div>
  );
};

export default GardenScene;
