import type { Season } from '../../types/game';
import type { WeatherKind } from '../../utils/weather';
import { OUTLINE, mix, rnd } from './artUtils';

// Оборудование для сцены сада. У каждой фигуры своя точка отсчёта, указанная в комментарии.

/** Лампа. 0,0 – точка подвеса сверху по центру */
export const LampFigure = ({ type, on, color }: { type: string; on: boolean; color: string }) => {
  const glow = on ? color : '#6b7280';
  return (
    <g strokeLinejoin="round">
      <path d="M -30 0 L -30 20 M 30 0 L 30 20" stroke={OUTLINE} strokeWidth={1.6} />
      {type === 'hps' ? (
        <>
          <path d="M -9 12 L 9 12 L 12 20 L -12 20 Z" fill="#4b5161" stroke={OUTLINE} strokeWidth={1.8} />
          <path d="M -16 20 L 16 20 L 44 38 L -44 38 Z" fill="#5d6475" stroke={OUTLINE} strokeWidth={2} />
          <path d="M -12 23 L -4 23 L -20 35 L -34 35 Z" fill="#fff" opacity={0.25} />
          <ellipse cy={38} rx={15} ry={6} fill={glow} stroke={OUTLINE} strokeWidth={1.6} />
        </>
      ) : type === 'fluorescent' ? (
        <>
          <path d="M -50 18 L 50 18 L 54 28 L -54 28 Z" fill="#e6e9ee" stroke={OUTLINE} strokeWidth={2} />
          {[30, 36].map((y) => <rect key={y} x={-48} y={y - 2} width={96} height={5} rx={2.5} fill={glow} stroke={OUTLINE} strokeWidth={1.2} />)}
        </>
      ) : (
        <>
          <rect x={-52} y={18} width={104} height={13} rx={4} fill="#3b404d" stroke={OUTLINE} strokeWidth={2} />
          <path d="M -46 21.5 L 30 21.5" stroke="#fff" strokeWidth={1.6} opacity={0.25} strokeLinecap="round" />
          {Array.from({ length: 10 }, (_, i) => (
            <circle key={i} cx={-43.5 + i * 9.7} cy={31} r={3} fill={i % 3 === 1 && on ? '#ffffff' : glow} stroke={OUTLINE} strokeWidth={1} />
          ))}
        </>
      )}
    </g>
  );
};

/** Крыльчатка. 0,0 – центр. speed 0 – стоит, 1 – максимум */
export const FanFigure = ({ radius, speed }: { radius: number; speed: number }) => (
  <g>
    <circle r={radius} fill="#2c313d" stroke={OUTLINE} strokeWidth={2} />
    <g className={speed > 0 ? 'art-spin' : undefined} style={speed > 0 ? { animationDuration: `${(2.4 - speed * 1.9).toFixed(2)}s` } : undefined}>
      {[0, 90, 180, 270].map((a) => (
        <path
          key={a}
          d={`M 0 0 C ${radius * 0.25} ${-radius * 0.6} ${radius * 0.8} ${-radius * 0.6} ${radius * 0.82} ${-radius * 0.1} Z`}
          transform={`rotate(${a})`}
          fill="#a9b4c6"
          stroke={OUTLINE}
          strokeWidth={1}
        />
      ))}
    </g>
    <circle r={radius * 0.62} fill="none" stroke="#e4e9f2" strokeWidth={0.8} opacity={0.6} />
    <path d={`M ${-radius} 0 L ${radius} 0 M 0 ${-radius} L 0 ${radius}`} stroke="#e4e9f2" strokeWidth={0.8} opacity={0.6} />
    <circle r={radius * 0.2} fill="#e4e9f2" stroke={OUTLINE} strokeWidth={1} />
  </g>
);

/** Бак для полива. 0,0 – центр дна */
export const TankFigure = ({ level, hasFertilizer }: { level: number; hasFertilizer: boolean }) => {
  const h = 48 * Math.max(0, Math.min(1, level));
  return (
    <g strokeLinejoin="round">
      <ellipse cy={1} rx={25} ry={4} fill="#000" opacity={0.2} />
      <rect x={-21} y={-54} width={42} height={54} rx={6} fill="#dceaf2" stroke={OUTLINE} strokeWidth={2} />
      {h > 1 && <rect x={-18.5} y={-2.5 - h} width={37} height={h} rx={4} fill={hasFertilizer ? '#6cc3a0' : '#5db4ea'} />}
      {h > 6 && <ellipse cy={-2 - h} rx={18} ry={2.6} fill="#fff" opacity={0.45} />}
      <path d="M -13 -46 L -13 -12" stroke="#fff" strokeWidth={3.5} strokeLinecap="round" opacity={0.6} />
      {[-14, -26, -38].map((y) => <path key={y} d={`M 13 ${y} L 19 ${y}`} stroke={OUTLINE} strokeWidth={1.2} />)}
      <rect x={-10} y={-60} width={20} height={7} rx={2.5} fill="#3f6f8e" stroke={OUTLINE} strokeWidth={1.8} />
    </g>
  );
};

/** Увлажнитель. 0,0 – центр дна */
export const HumidifierFigure = ({ on, level }: { on: boolean; level: number }) => (
  <g strokeLinejoin="round">
    {on && [0, 1, 2].map((i) => (
      <circle key={i} className="art-mist" cx={-3 + i * 3} cy={-36} r={5} fill="#ffffff" style={{ animationDelay: `${-i * 0.9}s` }} />
    ))}
    <path d="M -13 0 L -11 -22 Q -10 -30 0 -31 Q 10 -30 11 -22 L 13 0 Z" fill="#f1f4f8" stroke={OUTLINE} strokeWidth={1.8} />
    <rect x={-7} y={-19} width={14} height={13} rx={2.5} fill="#b9c6d4" stroke={OUTLINE} strokeWidth={1} />
    <rect x={-6} y={-7 - 11 * level} width={12} height={11 * level} rx={2} fill="#5db4ea" />
    <rect x={-4} y={-34} width={8} height={4} rx={1.5} fill="#64748b" stroke={OUTLINE} strokeWidth={1.2} />
    <circle cx={8} cy={-3.5} r={1.6} fill={on ? '#34d058' : '#94a3b8'} />
  </g>
);

/** Источник CO₂. 0,0 – центр дна */
export const Co2Figure = ({ bag, on }: { bag: boolean; on: boolean }) => (
  <g strokeLinejoin="round">
    {on && [0, 1, 2].map((i) => (
      <circle key={i} className="art-mist" cx={i * 4 - 4} cy={bag ? -44 : -72} r={2.6} fill="#eafff0" stroke="#7fae8d" strokeWidth={0.8} style={{ animationDelay: `${-i * 0.8}s` }} />
    ))}
    {bag ? (
      <path d="M -15 0 Q -18 -22 -11 -36 L 11 -36 Q 18 -22 15 0 Z" fill="#e7dcc0" stroke={OUTLINE} strokeWidth={1.8} />
    ) : (
      <>
        <rect x={-5} y={-66} width={10} height={9} rx={2} fill="#c8a24a" stroke={OUTLINE} strokeWidth={1.6} />
        <path d="M -13 0 L -13 -46 Q -13 -58 0 -58 Q 13 -58 13 -46 L 13 0 Z" fill="#4c8f63" stroke={OUTLINE} strokeWidth={2} />
        <path d="M -8 -6 L -8 -44" stroke="#fff" strokeWidth={2.6} strokeLinecap="round" opacity={0.35} />
      </>
    )}
    <rect x={-10} y={-27} width={20} height={12} rx={2} fill="#fff" stroke={OUTLINE} strokeWidth={1} />
    <text y={-17.8} textAnchor="middle" fontSize={8.5} fontWeight={700} fill={OUTLINE}>CO₂</text>
  </g>
);

/** Кондиционер. 0,0 – левый верхний угол */
export const CoolerFigure = ({ on }: { on: boolean }) => (
  <g strokeLinejoin="round">
    {on && [10, 23, 36].map((x, i) => (
      <path key={x} className="art-breeze" d={`M ${x} 27 q 4 5 0 10 q -4 5 0 10`} stroke="#7cc4ee" strokeWidth={2} strokeLinecap="round" fill="none" style={{ animationDelay: `${-i * 0.5}s` }} />
    ))}
    <rect width={46} height={22} rx={4} fill="#f5f7fa" stroke={OUTLINE} strokeWidth={2} />
    <path d="M 5 16.5 L 41 16.5" stroke="#8793a5" strokeWidth={2.4} strokeLinecap="round" />
    <circle cx={39} cy={6.5} r={2} fill={on ? '#34d058' : '#94a3b8'} />
  </g>
);

/** Табло датчиков. 0,0 – левый верхний угол */
export const SensorFigure = ({ lines }: { lines: string[] }) => (
  <g>
    <rect width={42} height={6 + lines.length * 11} rx={3.5} fill="#2c313d" stroke={OUTLINE} strokeWidth={1.8} />
    <rect x={3} y={3} width={36} height={lines.length * 11} rx={2} fill="#c4ecc0" />
    {lines.map((line, i) => (
      <text key={i} x={21} y={11.5 + i * 11} textAnchor="middle" fontSize={8.5} fontWeight={700} fill="#22402a">{line}</text>
    ))}
  </g>
);

/** Таймер света. 0,0 – центр */
export const TimerFigure = ({ hour }: { hour: number }) => (
  <g>
    <circle r={12} fill="#fff" stroke={OUTLINE} strokeWidth={2} />
    {[0, 90, 180, 270].map((a) => <path key={a} d="M 0 -9.5 L 0 -7.5" transform={`rotate(${a})`} stroke={OUTLINE} strokeWidth={1.4} />)}
    <path d="M 0 0 L 0 -6" transform={`rotate(${(hour % 12) * 30})`} stroke={OUTLINE} strokeWidth={2.2} strokeLinecap="round" />
    <path d="M 0 0 L 0 -7.5" stroke="#d8483c" strokeWidth={1.3} strokeLinecap="round" />
  </g>
);

/** Пейзаж за открытым грунтом и теплицей */
const GROUND: Record<Season, { sky: string; far: string; near: string; grass: string; soil: string }> = {
  spring: { sky: '#bfe6f7', far: '#a8d98c', near: '#86c56a', grass: '#6fb155', soil: '#8a6240' },
  summer: { sky: '#aee0f8', far: '#9fd08a', near: '#7fbd68', grass: '#6aa654', soil: '#8a6240' },
  autumn: { sky: '#d3e2ea', far: '#d9b35c', near: '#c98f45', grass: '#b0893f', soil: '#7d5838' },
  winter: { sky: '#d6e6f2', far: '#e6eff6', near: '#f3f8fb', grass: '#ffffff', soil: '#8f7a69' },
};

const DULL: WeatherKind[] = ['rain', 'fog', 'snow'];

/** Капли или снежинки. Два одинаковых слоя сдвигаются вниз, чтобы движение не прерывалось */
const Precipitation = ({ snow }: { snow: boolean }) => (
  <g className={snow ? 'art-snow' : 'art-rain'}>
    {[-300, 0].flatMap((shift) => Array.from({ length: 34 }, (_, i) => {
      const x = rnd(i) * 420 - 10;
      const y = rnd(i + 50) * 300 + shift;
      return snow
        ? <circle key={`${shift}${i}`} cx={x} cy={y} r={2 + rnd(i + 9) * 1.4} fill="#fff" stroke="#9fb6c8" strokeWidth={0.6} />
        : <path key={`${shift}${i}`} d={`M ${x} ${y} l -3 13`} stroke="#5f9fcb" strokeWidth={1.8} strokeLinecap="round" />;
    }))}
  </g>
);

export const OutdoorBackdrop = ({ night, season, weather }: { night: boolean; season: Season; weather: WeatherKind }) => {
  const ground = GROUND[season];
  const dull = DULL.includes(weather);
  const shade = (c: string) => (night ? mix(c, '#14233f', 0.62) : c);
  const sky = dull ? mix(ground.sky, '#9fb0bc', 0.6) : weather === 'heat' ? mix(ground.sky, '#ffe3a6', 0.55) : ground.sky;
  const cloud = dull ? '#dde4e9' : '#fff';
  const cloudy = dull || weather === 'cloudy';
  return (
    <g>
      <rect width={400} height={300} fill={shade(sky)} />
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
      <path d="M 0 190 Q 70 138 160 178 Q 250 132 400 176 L 400 300 L 0 300 Z" fill={shade(ground.far)} />
      <path d="M 0 212 Q 120 180 230 206 Q 320 186 400 206 L 400 300 L 0 300 Z" fill={shade(ground.near)} />
      <rect y={238} width={400} height={62} fill={shade(ground.soil)} />
      <path d="M 0 238 q 10 -7 20 0 t 20 0 t 20 0 t 20 0 t 20 0 t 20 0 t 20 0 t 20 0 t 20 0 t 20 0 t 20 0 t 20 0 t 20 0 t 20 0 t 20 0 t 20 0 t 20 0 t 20 0 t 20 0 t 20 0 L 400 244 L 0 244 Z" fill={shade(ground.grass)} />
      {weather === 'fog' && [96, 140, 186].map((y, i) => (
        <rect key={y} x={i % 2 ? 40 : -30} y={y} width={390} height={26} rx={13} fill={shade('#eef2f4')} opacity={0.6} />
      ))}
      {(weather === 'rain' || weather === 'snow') && <Precipitation snow={weather === 'snow'} />}
    </g>
  );
};
