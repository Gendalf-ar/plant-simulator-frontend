import { ViewLayer } from '../Decor/DecorFigures';
import type { Season } from '../../types/game';
import type { WeatherKind } from '../../utils/weather';
import { getEquipmentImage, getLampModel } from '../../data/imagePaths';
import { mix, rnd } from './artUtils';
import { Shot } from './Shot';

// Оборудование для сцены сада. У каждой фигуры своя точка отсчёта, указанная в комментарии.
// Снимки объёмных моделей лежат в public/images/equipment/scene.

const Led = ({ x, y, r }: { x: number; y: number; r: number }) => (
  <>
    <circle cx={x} cy={y} r={r * 2.2} fill="#5df08a" opacity={0.35} />
    <circle cx={x} cy={y} r={r} fill="#36d46c" />
  </>
);

const Shadow = ({ rx }: { rx: number }) => <ellipse cy={0.5} rx={rx} ry={rx * 0.15} fill="#1b2430" opacity={0.24} />;

/** Лампа. 0,0 – точка подвеса сверху по центру */
export const LampFigure = ({ id, on, color }: { id: string; on: boolean; color: string }) => (
  <g>
    {on && <ellipse cy={38} rx={60} ry={15} fill={color} opacity={0.35} />}
    <g transform="translate(0 26)"><Shot name={`${getLampModel(id)}-${on ? 'on' : 'off'}`} half={1.098} k={55} /></g>
  </g>
);

/** Крыльчатка. 0,0 – центр. speed 0 – стоит, 1 – максимум. duct – канальная вытяжка, иначе вентилятор с решёткой */
export const FanFigure = ({ radius, speed, duct = false }: { radius: number; speed: number; duct?: boolean }) => {
  const view = duct ? { half: 0.6, k: radius / 0.56 } : { half: 1.06, k: radius / 1.03 };
  return (
    <g>
      {!duct && <circle r={radius} fill="#1b2430" opacity={0.22} />}
      <Shot name={duct ? 'duct' : 'fan-back'} {...view} />
      <g className={speed > 0 ? 'art-spin' : undefined} style={speed > 0 ? { animationDuration: `${(2.4 - speed * 1.9).toFixed(2)}s` } : undefined}>
        <Shot name={duct ? 'duct-blades' : 'fan-blades'} {...view} />
      </g>
      {!duct && <Shot name="fan-front" {...view} />}
    </g>
  );
};

/** Угольный фильтр. 0,0 – середина верхней крышки, её закрывает вытяжка */
export const FilterFigure = ({ id }: { id: string }) => {
  const k = { 'filter-carbon-100': 15, 'filter-carbon-400': 18, 'filter-carbon-800': 21 }[id] ?? 18;
  // Модель снята лёжа, фланцем влево
  return <g transform={`translate(0 ${1.07 * k}) rotate(90)`}><Shot name="filter" half={1.15} k={k} /></g>;
};

/** Бак для полива. 0,0 – центр дна */
export const TankFigure = ({ level, hasFertilizer }: { level: number; hasFertilizer: boolean }) => {
  const h = 47 * Math.max(0, Math.min(1, level));
  return (
    <g>
      <Shadow rx={26} />
      {h > 1 && <rect x={-20.8} y={-1 - h} width={41.6} height={h} rx={Math.min(3, h / 2)} fill={hasFertilizer ? '#4fb878' : '#3f9fe2'} opacity={0.85} />}
      {h > 4 && <ellipse cy={-1 - h} rx={20} ry={1.8} fill="#fff" opacity={0.5} />}
      <Shot name="tank" half={1.15} at={1.08} k={27} />
    </g>
  );
};

/** Окошко уровня: x, низ и высота в единицах модели. inside – вода видна сквозь стенки */
const HUMIDIFIERS: Record<string, { half: number; at: number; k: number; x: number; bottom: number; height: number; led: [number, number]; inside?: boolean }> = {
  'humidifier-3l': { half: 0.75, at: 0.62, k: 30, x: 0.1, bottom: 0.34, height: 0.56, led: [0, 0.19] },
  'humidifier-5l': { half: 0.85, at: 0.75, k: 28, x: 0.41, bottom: 0.53, height: 0.7, led: [-0.22, 0.27], inside: true },
  'humidifier-12l': { half: 0.95, at: 0.85, k: 28, x: 0.075, bottom: 0.27, height: 0.52, led: [-0.14, 1.02] },
};

/** Увлажнитель. 0,0 – центр дна. isInside – стоит в тумбе, пара над ним не видно */
export const HumidifierFigure = ({ id, on, level, isInside }: { id: string; on: boolean; level: number; isInside?: boolean }) => {
  const { half, at, k, x, bottom, height, led, inside } = HUMIDIFIERS[id] ?? HUMIDIFIERS['humidifier-3l'];
  const water = height * level;
  return (
    <g>
      {on && !isInside && [0, 1, 2].map((i) => (
        <circle key={i} className="art-mist" cx={-3 + i * 3} cy={-(at + half) * k + 1} r={5} fill="#ffffff" style={{ animationDelay: `${-i * 0.9}s` }} />
      ))}
      <Shadow rx={18} />
      {inside && level > 0.02 && <rect x={-x * k} y={-(bottom + water) * k} width={2 * x * k} height={water * k} rx={1.5} fill="#4fb0e4" />}
      <Shot name={id in HUMIDIFIERS ? id : 'humidifier-3l'} half={half} at={at} k={k} />
      {/* Пустая часть окошка */}
      {!inside && level < 0.98 && <rect x={-x * k} y={-(bottom + height) * k} width={2 * x * k} height={(height - water) * k} rx={1.4} fill="#dfe6eb" />}
      {on && <Led x={led[0] * k} y={-led[1] * k} r={1.2} />}
    </g>
  );
};

const CO2_SOURCES: Record<string, { half: number; at: number; k: number }> = {
  'co2-bag': { half: 0.85, at: 0.8, k: 32 },
  'co2-cylinder': { half: 1, at: 0.9, k: 40 },
  'co2-station': { half: 1.3, at: 1.18, k: 25 },
};

/** Источник CO₂. 0,0 – центр дна */
export const Co2Figure = ({ id, on, isInside }: { id: string; on: boolean; isInside?: boolean }) => {
  const name = id in CO2_SOURCES ? id : 'co2-cylinder';
  const { half, at, k } = CO2_SOURCES[name];
  return (
    <g>
      {on && !isInside && [0, 1, 2].map((i) => (
        <circle key={i} className="art-mist" cx={i * 4 - 4} cy={-(at + half) * k + 1} r={2.6} fill="#eafff0" stroke="#8cc3a0" strokeWidth={0.7} style={{ animationDelay: `${-i * 0.8}s` }} />
      ))}
      <Shadow rx={18} />
      <Shot name={name} half={half} at={at} k={k} />
    </g>
  );
};

/** Пакет CO₂ на шнурке. 0,0 – верх пакета, rope – сколько до потолка */
export const GasBagFigure = ({ on, rope }: { on: boolean; rope: number }) => {
  const { half, at, k } = CO2_SOURCES['co2-bag'];
  return (
    <g>
      <path d={`M 0 ${-rope} V 3`} stroke="#67748c" strokeWidth={1.2} />
      <g transform={`translate(0 ${(at + half) * k - 2})`}><Shot name="co2-bag" half={half} at={at} k={k} /></g>
      {on && [0, 1, 2].map((i) => <circle key={i} className="art-gas" cx={i * 8 - 8} cy={2 * half * k - 2} r={2} fill="#eafff0" stroke="#8cc3a0" strokeWidth={0.7} style={{ animationDelay: `${-i * 0.8}s` }} />)}
    </g>
  );
};

/** Кондиционер. 0,0 – левый верхний угол */
export const CoolerFigure = ({ on }: { on: boolean }) => (
  <g>
    {on && [10, 23, 36].map((x, i) => (
      <path key={x} className="art-breeze" d={`M ${x} 25 q 4 5 0 10 q -4 5 0 10`} stroke="#62b8ec" strokeWidth={2.4} strokeLinecap="round" fill="none" style={{ animationDelay: `${-i * 0.5}s` }} />
    ))}
    <g transform="translate(23 13)">
      <Shot name="cooler" half={1.1} k={23} />
      {on && <text x={18.6} y={-0.9} textAnchor="middle" dominantBaseline="central" fontFamily="system-ui, sans-serif" fontSize={2.8} fontWeight={800} fill="#8fe8ff">18°</text>}
    </g>
  </g>
);

/** Наружный блок кондиционера или напольный кондиционер. 0,0 – центр дна */
export const OutdoorUnit = ({ id, on }: { id: string; on: boolean }) => (
  <g>
    <Shadow rx={20} />
    {id === 'cooler-small'
      ? <image href={getEquipmentImage(id)} x={-24} y={-47} width={48} height={48} />
      : <svg x={-24} y={-40} width={48} height={41} viewBox="66 131 300 252"><image href={getEquipmentImage('cooler-split')} width={384} height={384} /></svg>}
    {on && <Led x={id === 'cooler-small' ? 9 : 19} y={id === 'cooler-small' ? -12 : -6} r={1.3} />}
  </g>
);

/** Дозатор или кран рядом с баком. x, y – середина */
export const TankHelper = ({ id, x, y, size }: { id: string; x: number; y: number; size: number }) => (
  <image href={getEquipmentImage(id)} x={x - size / 2} y={y - size / 2} width={size} height={size} />
);

/** Обогреватель. 0,0 – центр дна */
export const HeaterFigure = ({ on, isInside }: { on: boolean; isInside?: boolean }) => (
  <g>
    {on && !isInside && [-9, 0, 9].map((x, i) => (
      <path key={x} className="art-breeze" d={`M ${x} -48 q 4 -5 0 -10 q -4 -5 0 -10`} stroke="#ff9a4a" strokeWidth={2.4} strokeLinecap="round" fill="none" style={{ animationDelay: `${-i * 0.5}s` }} />
    ))}
    <Shadow rx={18} />
    <Shot name={`heater-${on ? 'on' : 'off'}`} half={0.85} at={0.72} k={29} />
  </g>
);

/** Табло датчиков. 0,0 – левый верхний угол */
export const SensorFigure = ({ lines }: { lines: string[] }) => (
  <g>
    <g transform={`translate(21 ${lines.length > 1 ? 15 : 9.5})`}><Shot name={`sensor-${lines.length > 1 ? 2 : 1}`} half={1} k={22.8} /></g>
    {lines.map((line, i) => (
      <text key={i} x={21} y={(lines.length > 1 ? 9.6 : 9.8) + i * 11} textAnchor="middle" dominantBaseline="central" fontFamily="system-ui, sans-serif" fontSize={9} fontWeight={800} fill={i % 2 ? '#8fdcff' : '#b6f59a'}>{line}</text>
    ))}
  </g>
);

/** Табло датчика CO₂. 0,0 – центр */
export const Co2SensorFigure = ({ value }: { value: number }) => (
  <g fontFamily="system-ui, sans-serif" fontWeight={800} dominantBaseline="central">
    <Shot name="sensor-1" half={1} k={22.8} />
    <text x={-15.5} y={0.4} fontSize={8.4} fill="#ffe08a">{Math.round(value)}</text>
    <text x={15.5} y={1} textAnchor="end" fontSize={5.4} fill="#c9d6e2">CO₂</text>
  </g>
);

/** Лампочка: жёлтая с лучами – свет горит, серая – погашен. 0,0 – центр */
export const LightSign = ({ on }: { on: boolean }) => (
  <g strokeLinecap="round" strokeLinejoin="round">
    {on && <circle r={15} fill="#ffe27a" opacity={0.45} />}
    <circle r={10} fill={on ? '#fffbe6' : '#3c4658'} stroke={on ? '#f0b020' : '#8c97a8'} strokeWidth={1.4} />
    <path d="M -2.2 3 C -2.2 1.4 -4.3 0.5 -4.3 -2.2 A 4.3 4.3 0 0 1 4.3 -2.2 C 4.3 0.5 2.2 1.4 2.2 3 Z" fill={on ? '#ffc928' : 'none'} stroke={on ? '#a86a00' : '#aeb8c6'} strokeWidth={1.1} />
    <path d="M -1.9 5 H 1.9 M -1.2 6.8 H 1.2" stroke={on ? '#7a5a1c' : '#aeb8c6'} strokeWidth={1.1} />
    {!on && <path d="M -6 -6 L 6 6" stroke="#aeb8c6" strokeWidth={1.4} />}
  </g>
);

/** Таймер света с суточным диском. Огонёк зелёный, пока таймер держит лампу включённой. 0,0 – центр */
export const TimerFigure = ({ hour, on }: { hour: number; on: boolean }) => (
  <g>
    <Shot name="timer" half={0.95} k={19} />
    <path d="M 0 0 V -5.6" transform={`translate(0 -3) rotate(${hour * 15})`} stroke="#d2392c" strokeWidth={1.3} strokeLinecap="round" />
    {on && <circle cx={10.5} cy={-12} r={6} fill="#4be07a" opacity={0.45} />}
    <circle cx={10.5} cy={-12} r={3.4} fill={on ? '#3fe070' : '#5b2a2a'} stroke="#1d242c" strokeWidth={1} />
  </g>
);

/** Пейзаж за открытым грунтом и теплицей */
const GROUND: Record<Season, { sky: string; far: string; near: string; grass: string; soil: string }> = {
  spring: { sky: '#bfe6f7', far: '#a8d98c', near: '#86c56a', grass: '#6fb155', soil: '#8a6240' },
  summer: { sky: '#aee0f8', far: '#9fd08a', near: '#7fbd68', grass: '#6aa654', soil: '#8a6240' },
  autumn: { sky: '#d3e2ea', far: '#d9b35c', near: '#c98f45', grass: '#b0893f', soil: '#7d5838' },
  winter: { sky: '#d6e6f2', far: '#e6eff6', near: '#f3f8fb', grass: '#ffffff', soil: '#dfe9f2' },
};

const DULL: WeatherKind[] = ['rain', 'fog', 'snow'];

/** Капли или снежинки. Два одинаковых слоя сдвигаются вниз, чтобы движение не прерывалось */
export const Precipitation = ({ snow, shifts = [-300, 0] }: { snow: boolean; shifts?: number[] }) => (
  <g className={snow ? 'art-snow' : 'art-rain'}>
    {shifts.flatMap((shift) => Array.from({ length: 34 }, (_, i) => {
      const x = rnd(i) * 420 - 10;
      const y = rnd(i + 50) * 300 + shift;
      return snow
        ? <circle key={`${shift}${i}`} cx={x} cy={y} r={2 + rnd(i + 9) * 1.4} fill="#fff" stroke="#9fb6c8" strokeWidth={0.6} />
        : <path key={`${shift}${i}`} d={`M ${x} ${y} l -3 13`} stroke="#5f9fcb" strokeWidth={1.8} strokeLinecap="round" />;
    }))}
  </g>
);

export const OutdoorBackdrop = ({ night, season, weather, view, tall }: {
  night: boolean; season: Season; weather: WeatherKind; view?: string;
  /** Сколько неба сверху и земли снизу добавить для высокой картинки */
  tall?: { top: number; bottom: number };
}) => {
  const ground = GROUND[season];
  const dull = DULL.includes(weather);
  const shade = (c: string) => (night ? mix(c, '#14233f', 0.62) : c);
  const sky = dull ? mix(ground.sky, '#9fb0bc', 0.6) : weather === 'heat' ? mix(ground.sky, '#ffe3a6', 0.55) : ground.sky;
  const cloud = dull ? '#dde4e9' : '#fff';
  const cloudy = dull || weather === 'cloudy';
  return (
    <g>
      <rect y={-(tall?.top ?? 0)} width={400} height={300 + (tall?.top ?? 0)} fill={shade(sky)} />
      {night && !dull && (
        <>
          <circle cx={338} cy={44} r={15} fill="#f5efcf" />
          <circle cx={345} cy={39} r={13} fill={shade(sky)} />
          {[[40, 30], [92, 58], [150, 24], [226, 46], [286, 22], [372, 88], [24, 92]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={1.4} fill="#fff" />)}
        </>
      )}
      {!night && !dull && (
        <>
          {weather === 'heat' && <circle cx={338} cy={46} r={34} fill="#ffc34d" opacity={0.35} />}
          <circle cx={338} cy={46} r={weather === 'heat' ? 24 : 19} fill={weather === 'heat' ? '#ffb52e' : '#ffd95a'} />
        </>
      )}
      {(cloudy || !night) && weather !== 'heat' && (
        <g fill={shade(cloud)} opacity={0.92}>
          <ellipse cx={74} cy={50} rx={27} ry={10} /><ellipse cx={90} cy={42} rx={17} ry={11} />
          <ellipse cx={238} cy={34} rx={21} ry={8} /><ellipse cx={225} cy={28} rx={12} ry={8} />
          {cloudy && (
            <>
              <ellipse cx={322} cy={50} rx={40} ry={13} /><ellipse cx={306} cy={39} rx={22} ry={14} /><ellipse cx={336} cy={37} rx={18} ry={13} />
              <ellipse cx={156} cy={30} rx={32} ry={11} /><ellipse cx={146} cy={21} rx={18} ry={11} />
            </>
          )}
        </g>
      )}
      {view ? (
        <ViewLayer id={view} near={shade(ground.near)} night={night} tint={(c) => shade(mix(c, dull ? '#aab6bf' : season === 'winter' ? '#f3f8fb' : c, 0.3))} />
      ) : (
        <>
          <path d="M 0 190 Q 70 138 160 178 Q 250 132 400 176 L 400 300 L 0 300 Z" fill={shade(ground.far)} />
          <path d="M 0 212 Q 120 180 230 206 Q 320 186 400 206 L 400 300 L 0 300 Z" fill={shade(ground.near)} />
        </>
      )}
      <rect y={238} width={400} height={Math.max(62, tall?.bottom ?? 0)} fill={shade(ground.soil)} />
      <path d="M 0 238 q 10 -7 20 0 t 20 0 t 20 0 t 20 0 t 20 0 t 20 0 t 20 0 t 20 0 t 20 0 t 20 0 t 20 0 t 20 0 t 20 0 t 20 0 t 20 0 t 20 0 t 20 0 t 20 0 t 20 0 t 20 0 L 400 244 L 0 244 Z" fill={shade(ground.grass)} />
      {weather === 'fog' && [96, 140, 186].map((y, i) => (
        <rect key={y} x={i % 2 ? 40 : -30} y={y} width={390} height={26} rx={13} fill={shade('#eef2f4')} opacity={0.6} />
      ))}
    </g>
  );
};
