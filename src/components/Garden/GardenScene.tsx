// src/components/Garden/GardenScene.tsx

import { getNow } from '../../utils/clock';
import { useId } from 'react';
import { useGameStore } from '../../store/gameStore';
import { usePlantStore } from '../../store/plantStore';
import { EQUIPMENT_SHOP } from '../../config/equipment';
import { findStrain } from '../../config/seeds/registry';
import { isLightCurrentlyOn } from '../../utils/lighting';
import { getClimateTargets } from '../../utils/climateTargets';
import { getWeather } from '../../utils/weather';
import { getPot, mix } from '../Art/artUtils';
import { PotFigure } from '../Art/PotFigure';
import {
  Co2Figure,
  CoolerFigure,
  FanFigure,
  FilterFigure,
  HumidifierFigure,
  LampFigure,
  OutdoorBackdrop,
  SensorFigure,
  TankFigure,
  TimerFigure,
} from '../Art/EquipmentFigures';
import { DecorFigure, FenceLayer, GarlandLayer, PathLayer, RugLayer, WallLayer } from '../Decor/DecorFigures';
import { TALL_FIGURES } from '../../data/decor';
import { isHoliday } from '../../data/holiday';
import type { DecorSetup } from '../../data/decor';
import type { PlantState } from '../../types/plant';
import type { GardenView } from '../../utils/gardenView';
import type { PlantNeed } from '../../utils/plantNeeds';
import { ScenePlant } from './ScenePlant';

interface GardenSceneProps {
  onPlantClick: (index: number) => void;
  onNeed: (plant: PlantState, need: PlantNeed) => void;
  /** Примерка украшений: другой набор и другое место вместо выбранных игроком */
  tryOn?: { decor: DecorSetup; boxId: string | null };
  /** Сад друга вместо своего */
  visit?: GardenView;
}

const MAX_VISIBLE = 5;
const FLOOR = 266;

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
const getFigureScale = (id: string, isCornerBusy: boolean) => (TALL_FIGURES.includes(id) ? 1.2 : isCornerBusy ? 1.25 : 1.6);

const GardenScene = ({ onPlantClick, onNeed, tryOn, visit }: GardenSceneProps) => {
  const { selectedEquipment, decor: ownDecor, climate, inventory, season, day } = { ...useGameStore(), ...visit };
  const ownPlants = usePlantStore((s) => s.plants);
  const plants = visit?.plants ?? ownPlants;
  const uid = useId().replace(/\W/g, '');

  const eq = tryOn ? { ...selectedEquipment, boxId: tryOn.boxId } : selectedEquipment;
  const decor = tryOn?.decor ?? ownDecor;
  const box = EQUIPMENT_SHOP.boxes.find((b) => b.id === eq.boxId);
  const boxType = box?.type ?? 'none';
  const outdoor = boxType === 'open' || boxType === 'greenhouse';
  const hour = new Date(getNow()).getHours();
  const night = hour < 6 || hour >= 21;

  const weather = getWeather(season, day).kind;
  // На примерке показываем сад таким, каким он будет и после праздника
  const isFestive = !tryOn && isHoliday();

  // Свет
  const lamp = EQUIPMENT_SHOP.lights.find((l) => l.id === eq.lightId);
  const dim = (eq.lightDimLevel ?? 100) / 100;
  const lampOn = !!lamp && dim > 0 && isLightCurrentlyOn(eq);
  const lampColor = lamp ? getLampColor(lamp.type, eq.lightSpectrumMode ?? lamp.spectrumType) : '#ffffff';

  // Вентиляция, климат, полив
  const hasExhaust = !!eq.exhaustId || !!eq.variableExhaustId;
  const exhaustSpeed = eq.variableExhaustId && !eq.exhaustId ? (eq.exhaustCurrentPower ?? 0) / 100 : 0.8;
  const { humidity: targetHumidity } = getClimateTargets(eq, plants);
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

  const width = outdoor ? 270 : BOX_WIDTH[eq.boxId ?? ''] ?? 216;
  const left = 200 - width / 2;
  const right = 200 + width / 2;
  const ceiling = 26;

  const visible = plants.slice(0, MAX_VISIBLE);
  const slot = (width - 16) / Math.max(1, visible.length);
  const scale = Math.min(0.92, slot / 108);

  return (
    <div className="relative w-full mx-auto rounded-2xl overflow-hidden shadow-card-hover ring-4 ring-white dark:ring-surface-700">
      <svg viewBox="0 0 400 300" className="block w-full h-auto select-none" role="group" aria-label="Сад">
        <defs>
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
            <OutdoorBackdrop night={night} season={season} weather={weather} view={decor.view} isFestive={isFestive} />
            <g style={night ? { filter: 'brightness(0.55) saturate(0.8)' } : undefined}>
              {decor.fence && <FenceLayer id={decor.fence} />}
              {decor.path && <PathLayer id={decor.path} />}
            </g>
          </>
        ) : (
          <g>
            <rect width={400} height={300} fill={`url(#${uid}room)`} />
            {decor.wall ? <WallLayer id={decor.wall} /> : [20, 60, 100, 140, 180, 220, 260, 300, 340, 380].map((x) => <path key={x} d={`M ${x} 0 V 236`} stroke="#ecd6ab" strokeWidth={1.2} opacity={0.7} />)}
            <rect y={234} width={400} height={18} fill="#fffaf0" />
            <path d="M 0 234.6 H 400" stroke="#e0c99c" strokeWidth={1.4} />
            <rect y={251} width={400} height={49} fill={`url(#${uid}wood)`} />
            <path d="M 0 251 H 400" stroke="#8f5f36" strokeWidth={1.6} opacity={0.6} />
            <path d="M 0 266 H 400 M 0 283 H 400 M 70 251 L 58 266 M 240 251 L 247 266 M 150 266 L 138 283 M 330 266 L 342 283 M 60 283 L 46 300 M 226 283 L 230 300" stroke="#94643b" strokeWidth={1.1} opacity={0.55} />
            {decor.rug && <RugLayer id={decor.rug} />}
            {/* Окно с погодой, между кондиционером и баком */}
            <rect x={3} y={100} width={left - 18} height={80} rx={7} fill="#fffdf6" stroke="#c9a972" strokeWidth={1.3} />
            <svg x={8} y={105} width={left - 28} height={66} viewBox={decor.view ? '232 44 140 176' : '232 0 140 176'} preserveAspectRatio="xMidYMid slice">
              <OutdoorBackdrop night={night} season={season} weather={weather} view={decor.view} isFestive={isFestive} />
            </svg>
            <path d={`M ${8 + (left - 28) / 2} 104 V 172 M 8 137 H ${left - 20}`} stroke="#fffdf6" strokeWidth={3} />
            <rect x={0} y={173} width={left - 12} height={8} rx={3} fill="#fffaf0" stroke="#c9a972" strokeWidth={1.2} />
          </g>
        )}

        {/* Бокс */}
        {boxType === 'growbox' && (
          <g strokeLinejoin="round">
            <ellipse cx={204} cy={283} rx={width / 2 + 28} ry={7} fill="#3b2410" opacity={0.28} />
            <path d={`M ${right + 8} 14 L ${right + 22} 23 V 270 L ${right + 8} 281 Z`} fill="#2b3245" stroke="#1f2536" strokeWidth={1.2} />
            <path d={`M ${right + 12} 60 L ${right + 18} 63 M ${right + 12} 66 L ${right + 18} 69 M ${right + 12} 72 L ${right + 18} 75`} stroke="#5d6a86" strokeWidth={1.8} strokeLinecap="round" />
            <rect x={left - 10} y={11} width={width + 20} height={271} rx={13} fill={`url(#${uid}frame)`} stroke="#232a3b" strokeWidth={1.5} />
            <path d={`M ${left - 3} 14.5 H ${right - 30}`} stroke="#fff" strokeWidth={1.8} strokeLinecap="round" opacity={0.4} />
            <rect x={left} y={ceiling - 5} width={width} height={252} rx={7} fill={`url(#${uid}wall)`} stroke="#232a3b" strokeWidth={1.3} />
            {/* Отражающая плёнка на стенах */}
            <path d={`M ${left} ${ceiling} L ${left + 18} ${ceiling + 9} V 233 L ${left} 247 Z`} fill="#232a3b" opacity={0.2} />
            <path d={`M ${right} ${ceiling} L ${right - 18} ${ceiling + 9} V 233 L ${right} 247 Z`} fill="#232a3b" opacity={0.32} />
            <path d={`M ${left + 2} ${ceiling - 3} H ${right - 2} L ${right - 18} ${ceiling + 9} H ${left + 18} Z`} fill="#232a3b" opacity={0.34} />
            {[0.2, 0.4, 0.6, 0.8].map((k) => <path key={k} d={`M ${left + 18 + (width - 36) * k} ${ceiling + 9} V 233`} stroke="#fff" strokeWidth={1} opacity={0.22} />)}
            {[84, 134, 184].map((y) => <path key={y} d={`M ${left + 18} ${y} H ${right - 18}`} stroke="#fff" strokeWidth={1} opacity={0.18} />)}
            <path d={`M ${left + 1} 247 L ${left + 18} 233 H ${right - 18} L ${right - 1} 247 V 266 Q ${right - 1} 272 ${right - 7} 272 H ${left + 7} Q ${left + 1} 272 ${left + 1} 266 Z`} fill="#3b445b" />
            <path d={`M ${left + 18} 233 H ${right - 18} L ${right - 3} 246 H ${left + 3} Z`} fill="#4d5874" />
            {/* Молния и бегунок */}
            <path d={`M ${left - 5} 26 V 270`} stroke="#aab4c9" strokeWidth={1.5} strokeDasharray="2 2.6" />
            <path d={`M ${left - 5} 146 v 10`} stroke="#f0b33c" strokeWidth={3.4} strokeLinecap="round" />
          </g>
        )}
        {boxType === 'greenhouse' && (
          <g fill="none" strokeLinejoin="round" strokeLinecap="round">
            <path d={`M ${left - 8} 264 V 96 L 200 18 L ${right + 8} 96 V 264 Z`} fill="#eafaff" fillOpacity={0.36} stroke="#5c8f86" strokeWidth={6.4} />
            <path
              d={`M ${left - 8} 264 V 96 L 200 18 L ${right + 8} 96 V 264 M ${left - 8} 96 H ${right + 8} M 200 18 V 96 M ${left + 60} 59 V 264 M ${right - 60} 59 V 264 M ${left - 8} 180 H ${right + 8}`}
              stroke="#fbfffd"
              strokeWidth={3.8}
            />
            <path d={`M ${left - 14} 96 L 200 13 L ${right + 14} 96`} stroke="#3c7d6d" strokeWidth={7.4} />
            <path d={`M ${left - 13} 94.4 L 200 11.4 L ${right + 10} 92.6`} stroke="#79c4ae" strokeWidth={2.6} />
            <path d={`M ${left + 10} 166 l 34 -40 M ${left + 25} 168 l 22 -26 M ${right - 46} 166 l 34 -40 M 150 82 l 22 -20`} stroke="#fff" strokeWidth={4.4} opacity={0.75} />
            <rect x={left - 13} y={258} width={width + 26} height={17} rx={4} fill="#c98f58" stroke="#7f5228" strokeWidth={1.4} />
            <path d={`M ${left - 8} 262 H ${right - 20}`} stroke="#f0c896" strokeWidth={2} opacity={0.8} />
            <path d={`M ${left + 50} 259 V 274 M ${left + 130} 259 V 274 M ${right - 60} 259 V 274`} stroke="#7f5228" strokeWidth={1.1} opacity={0.7} />
          </g>
        )}
        {boxType === 'none' && (
          <g>
            <rect x={left} y={26} width={width} height={246} rx={10} fill="#fff" fillOpacity={0.35} stroke="#8b9a83" strokeWidth={3} strokeDasharray="9 8" />
            <text x={200} y={140} textAnchor="middle" fontSize={15} fontWeight={600} fill="#62705b">Здесь будет бокс</text>
          </g>
        )}

        {/* Лампа и луч света */}
        {lamp && (
          <>
            {lampOn && (
              <polygon
                className="art-glow"
                points={`158,${ceiling + 30} 242,${ceiling + 30} ${right - 4},${FLOOR + 4} ${left + 4},${FLOOR + 4}`}
                fill={`url(#${uid}light)`}
                opacity={0.35 + dim * 0.65}
              />
            )}
            <g transform={`translate(200 ${ceiling - 4})`}>
              <LampFigure id={lamp.id} on={lampOn} color={lampColor} />
            </g>
          </>
        )}

        {/* Вентиляция */}
        {hasExhaust && (
          <g transform={`translate(${right - 24} ${ceiling + 20})`}>
<path d="M -8 -10 V -30 H 8 V -10" fill="#c3ccda" stroke="#67748c" strokeWidth={1.2} />
            <path d="M -8 -26 H 8 M -8 -22 H 8 M -8 -18 H 8" stroke="#67748c" strokeWidth={1.1} opacity={0.7} />
            <path d="M -4.6 -29 V -14" stroke="#fff" strokeWidth={2} opacity={0.7} />
            <FanFigure duct radius={17} speed={exhaustSpeed} />
          </g>
        )}
        {eq.filterId && <g transform={`translate(${right - 24} ${ceiling + 40})`}><FilterFigure id={eq.filterId} /></g>}
        {eq.fanId && (
          <g transform={`translate(${right - 19} 128)`}>
            <path d="M 0 0 L 17 12" stroke="#4c5871" strokeWidth={5} strokeLinecap="round" />
            <FanFigure radius={17} speed={0.9} />
          </g>
        )}

        {sensorLines.length > 0 && (
          <g transform={`translate(${left + 6} ${ceiling + 4})`}><SensorFigure lines={sensorLines} /></g>
        )}

        {(decor.garland || isFestive) && <GarlandLayer id={decor.garland ?? 'garland-newyear'} night={night} />}

        {/* Растения или пустой горшок */}
        {visible.map((plant, i) => (
          <ScenePlant
            key={plant.plantId}
            plant={plant}
            name={visit?.names[plant.plantId] ?? findStrain(plant.strainId)?.name ?? 'Растение'}
            x={left + 8 + slot * (i + 0.5)}
            floor={FLOOR - (visible.length > 3 && i % 2 ? 12 : 0)}
            scale={scale}
            onClick={() => onPlantClick(i)}
            onNeed={(need) => onNeed(plant, need)}
          />
        ))}
        {plants.length === 0 && eq.potId && (
          <g transform={`translate(200 ${FLOOR - getPot(eq.potId).height})`}>
            <PotFigure potId={eq.potId} substrateId={eq.substrateId} moisture={30} />
          </g>
        )}

        {/* Оборудование вокруг */}
        {eq.humidifierId && (
          <g transform={`translate(${left + 17} ${FLOOR + 4}) scale(0.85)`}>
            <HumidifierFigure id={eq.humidifierId} on={humidifierOn} level={Math.min(1, humidifierWater / humidifierCapacity)} />
          </g>
        )}
        {eq.coolerId && <g transform="translate(6 44)"><CoolerFigure on={eq.coolerMode === 'on'} /></g>}
        {hasTank && (
          <g>
            <path d={`M 28 222 Q 28 204 44 208 L ${left - 2} 214`} stroke="#2a6f9f" strokeWidth={5} fill="none" strokeLinecap="round" />
            <path d={`M 28 222 Q 28 204 44 208 L ${left - 2} 214`} stroke="#8fd3f5" strokeWidth={2.4} fill="none" strokeLinecap="round" />
            <g transform="translate(28 284)">
              <TankFigure level={eq.tankWater / eq.tankCapacity} hasFertilizer={eq.tankNPK.n + eq.tankNPK.p + eq.tankNPK.k > 0} />
            </g>
          </g>
        )}
        {eq.co2GeneratorId && (
          <g transform="translate(379 286)">
            <Co2Figure id={eq.co2GeneratorId} on={eq.co2Mode !== 'off' && (eq.co2Remaining ?? 0) > 0} />
          </g>
        )}
        {/* Фигурки стоят на переднем плане. Если угол занят баком или баллоном, они отодвигаются к растениям */}
        {decor.left && (
          <g transform={`translate(${hasTank ? 76 : 44} 295) scale(${getFigureScale(decor.left, hasTank)})`} pointerEvents="none">
            <DecorFigure id={decor.left} night={night} />
          </g>
        )}
        {decor.right && (
          <g transform={`translate(${eq.co2GeneratorId ? 328 : 353} 295) scale(${getFigureScale(decor.right, !!eq.co2GeneratorId)})`} pointerEvents="none">
            <DecorFigure id={decor.right} night={night} />
          </g>
        )}
        {eq.timerId && <g transform="translate(382 64)"><TimerFigure hour={hour} /></g>}
      </svg>

      {plants.length > MAX_VISIBLE && (
        <div className="absolute top-2 left-2 bg-black/60 text-white text-xs px-2 py-1 rounded-full pointer-events-none">
          ещё {plants.length - MAX_VISIBLE}
        </div>
      )}
    </div>
  );
};

export default GardenScene;
