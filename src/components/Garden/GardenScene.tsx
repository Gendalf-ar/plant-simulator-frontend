// src/components/Garden/GardenScene.tsx

import { useId } from 'react';
import { useGameStore } from '../../store/gameStore';
import { usePlantStore } from '../../store/plantStore';
import { EQUIPMENT_SHOP } from '../../config/equipment';
import { SEED_STRAINS } from '../../data/seedData';
import { isLightCurrentlyOn } from '../../utils/lighting';
import { getWeather } from '../../utils/weather';
import { OUTLINE, getPot } from '../Art/artUtils';
import { PotFigure } from '../Art/PotFigure';
import {
  Co2Figure,
  CoolerFigure,
  FanFigure,
  HumidifierFigure,
  LampFigure,
  OutdoorBackdrop,
  SensorFigure,
  TankFigure,
  TimerFigure,
} from '../Art/EquipmentFigures';
import type { PlantState } from '../../types/plant';
import type { PlantNeed } from '../../utils/plantNeeds';
import { ScenePlant } from './ScenePlant';

interface GardenSceneProps {
  onPlantClick: (index: number) => void;
  onNeed: (plant: PlantState, need: PlantNeed) => void;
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

const GardenScene = ({ onPlantClick, onNeed }: GardenSceneProps) => {
  const { selectedEquipment: eq, climate, inventory, season, day } = useGameStore();
  const { plants } = usePlantStore();
  const uid = useId().replace(/\W/g, '');

  const box = EQUIPMENT_SHOP.boxes.find((b) => b.id === eq.boxId);
  const boxType = box?.type ?? 'none';
  const outdoor = boxType === 'open' || boxType === 'greenhouse';
  const hour = new Date().getHours();
  const night = hour < 6 || hour >= 21;

  const weather = getWeather(season, day).kind;

  // Свет
  const lamp = EQUIPMENT_SHOP.lights.find((l) => l.id === eq.lightId);
  const dim = (eq.lightDimLevel ?? 100) / 100;
  const lampOn = !!lamp && dim > 0 && isLightCurrentlyOn(eq);
  const lampColor = lamp ? getLampColor(lamp.type, eq.lightSpectrumMode ?? lamp.spectrumType) : '#ffffff';

  // Вентиляция, климат, полив
  const hasExhaust = !!eq.exhaustId || !!eq.variableExhaustId;
  const exhaustSpeed = eq.variableExhaustId && !eq.exhaustId ? (eq.exhaustCurrentPower ?? 0) / 100 : 0.8;
  const humidifier = inventory.find((i) => i.id === eq.humidifierId)?.equipment;
  const humidifierCapacity = humidifier && 'capacity' in humidifier ? Number(humidifier.capacity) : 3;
  const humidifierWater = eq.humidifierWater ?? 0;
  const humidifierOn = humidifierWater > 0 && (
    eq.humidifierMode === 'on'
    || (eq.humidifierMode === 'auto' && !!eq.climateControllerId && !!eq.sensorHumidityId
      && eq.targetHumidity !== null && climate.humidity < eq.targetHumidity)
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
    <div className="relative w-full mx-auto rounded-2xl overflow-hidden shadow-card">
      <svg viewBox="0 0 400 300" className="block w-full h-auto select-none" role="group" aria-label="Сад">
        <defs>
          <linearGradient id={`${uid}light`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={lampColor} stopOpacity={0.75} />
            <stop offset="1" stopColor={lampColor} stopOpacity={0.12} />
          </linearGradient>
          <linearGradient id={`${uid}wall`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={lampOn ? '#a59cc4' : '#5f6077'} />
            <stop offset="1" stopColor={lampOn ? '#7f7a9e' : '#46475a'} />
          </linearGradient>
        </defs>

        {/* Фон */}
        {outdoor ? <OutdoorBackdrop night={night} season={season} weather={weather} /> : (
          <g>
            <rect width={400} height={300} fill="#e6eedd" />
            {[40, 120, 200, 280, 360].map((x) => <path key={x} d={`M ${x} 0 L ${x} 250`} stroke="#d8e3cc" strokeWidth={18} />)}
            <rect y={250} width={400} height={50} fill="#c99f70" />
            <path d="M 0 250 L 400 250" stroke="#a97f53" strokeWidth={3} />
            <path d="M 0 268 L 400 268 M 0 285 L 400 285 M 70 251 L 60 268 M 240 251 L 246 268 M 150 268 L 140 285 M 330 268 L 340 285" stroke="#b58a5c" strokeWidth={1.4} />
            {/* Окно с погодой, между кондиционером и баком */}
            <svg x={7} y={104} width={left - 26} height={72} viewBox="232 0 140 190" preserveAspectRatio="xMidYMid slice">
              <OutdoorBackdrop night={night} season={season} weather={weather} />
            </svg>
            <rect x={7} y={104} width={left - 26} height={72} rx={2} fill="none" stroke={OUTLINE} strokeWidth={6} />
            <rect x={7} y={104} width={left - 26} height={72} rx={2} fill="none" stroke="#fff" strokeWidth={3} />
            <path d={`M 7 140 H ${left - 19}`} stroke="#fff" strokeWidth={2.4} />
          </g>
        )}

        {/* Бокс */}
        {boxType === 'growbox' && (
          <g strokeLinejoin="round">
            <ellipse cx={200} cy={282} rx={width / 2 + 24} ry={7} fill="#000" opacity={0.2} />
            <path d={`M ${right + 9} 14 L ${right + 23} 22 L ${right + 23} 272 L ${right + 9} 281 Z`} fill="#272a35" stroke={OUTLINE} strokeWidth={2} />
            <rect x={left - 9} y={12} width={width + 18} height={269} rx={7} fill="#3d414f" stroke={OUTLINE} strokeWidth={2.4} />
            <rect x={left} y={ceiling - 5} width={width} height={252} rx={4} fill={`url(#${uid}wall)`} stroke={OUTLINE} strokeWidth={2} />
            <path d={`M ${left + 2} 246 L ${left + 18} 232 L ${right - 18} 232 L ${right - 2} 246 L ${right - 2} 271 L ${left + 2} 271 Z`} fill="#33353f" />
            <path
              d={`M ${left + 18} ${ceiling + 8} L ${left + 18} 232 L ${right - 18} 232 L ${right - 18} ${ceiling + 8} Z M ${left + 2} ${ceiling - 3} L ${left + 18} ${ceiling + 8} M ${right - 2} ${ceiling - 3} L ${right - 18} ${ceiling + 8}`}
              fill="none"
              stroke="#2f3140"
              strokeWidth={1.4}
              opacity={0.55}
            />
            <path d={`M ${left + 30} 60 l 22 -18 M ${left + 30} 82 l 46 -38`} stroke="#fff" strokeWidth={3} strokeLinecap="round" opacity={0.14} />
            <path d={`M ${left - 4.5} 20 L ${left - 4.5} 272`} stroke="#6a7083" strokeWidth={1.4} strokeDasharray="2 3" />
          </g>
        )}
        {boxType === 'greenhouse' && (
          <g fill="none" strokeLinejoin="round">
            <path d={`M ${left - 8} 272 L ${left - 8} 96 L 200 18 L ${right + 8} 96 L ${right + 8} 272 Z`} fill="#eafaff" fillOpacity={0.42} stroke={OUTLINE} strokeWidth={7} />
            <path
              d={`M ${left - 8} 272 L ${left - 8} 96 L 200 18 L ${right + 8} 96 L ${right + 8} 272 M ${left - 8} 96 L ${right + 8} 96 M 200 18 L 200 96 M ${left + 60} 59 L ${left + 60} 270 M ${right - 60} 59 L ${right - 60} 270 M ${left - 8} 180 L ${right + 8} 180`}
              stroke="#f4f7f5"
              strokeWidth={3.6}
            />
            <path d={`M ${left + 10} 168 l 34 -40 M ${left + 24} 170 l 24 -28 M ${right - 46} 168 l 34 -40`} stroke="#fff" strokeWidth={4} strokeLinecap="round" opacity={0.65} />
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
              <LampFigure type={lamp.type} on={lampOn} color={lampColor} />
            </g>
          </>
        )}

        {/* Вентиляция */}
        {hasExhaust && (
          <g transform={`translate(${right - 24} ${ceiling + 20})`}>
            <path d="M -8 -12 L -8 -30 L 8 -30 L 8 -12" fill="#9aa3b4" stroke={OUTLINE} strokeWidth={1.8} />
            <path d="M -8 -18 L 8 -18 M -8 -24 L 8 -24" stroke={OUTLINE} strokeWidth={1} opacity={0.6} />
            <FanFigure radius={15} speed={exhaustSpeed} />
          </g>
        )}
        {eq.fanId && (
          <g transform={`translate(${right - 19} 128)`}>
            <path d="M 0 0 L 17 12" stroke={OUTLINE} strokeWidth={5} strokeLinecap="round" />
            <FanFigure radius={14} speed={0.9} />
          </g>
        )}

        {sensorLines.length > 0 && (
          <g transform={`translate(${left + 6} ${ceiling + 4})`}><SensorFigure lines={sensorLines} /></g>
        )}

        {/* Растения или пустой горшок */}
        {visible.map((plant, i) => (
          <ScenePlant
            key={plant.plantId}
            plant={plant}
            name={SEED_STRAINS.find((s) => s.id === plant.strainId)?.name ?? 'Растение'}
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
            <HumidifierFigure on={humidifierOn} level={Math.min(1, humidifierWater / humidifierCapacity)} />
          </g>
        )}
        {eq.coolerId && <g transform="translate(6 44)"><CoolerFigure on={eq.coolerMode === 'on'} /></g>}
        {hasTank && (
          <g>
            <path d={`M 28 226 Q 28 206 44 208 L ${left - 2} 214`} stroke={OUTLINE} strokeWidth={5} fill="none" strokeLinecap="round" />
            <path d={`M 28 226 Q 28 206 44 208 L ${left - 2} 214`} stroke="#6fa8c9" strokeWidth={2.6} fill="none" strokeLinecap="round" />
            <g transform="translate(28 284)">
              <TankFigure level={eq.tankWater / eq.tankCapacity} hasFertilizer={eq.tankNPK.n + eq.tankNPK.p + eq.tankNPK.k > 0} />
            </g>
          </g>
        )}
        {eq.co2GeneratorId && (
          <g transform="translate(379 286)">
            <Co2Figure bag={eq.co2GeneratorId === 'co2-bag'} on={eq.co2Mode !== 'off' && (eq.co2Remaining ?? 0) > 0} />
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
