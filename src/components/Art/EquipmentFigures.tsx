import { ViewLayer } from '../Decor/DecorFigures';
import type { Season } from '../../types/game';
import type { WeatherKind } from '../../utils/weather';
import { mix, rnd } from './artUtils';

// Оборудование для сцены сада. У каждой фигуры своя точка отсчёта, указанная в комментарии.
// Свет падает слева сверху, контур – темнее заливки, но в её тоне.

const GRADIENTS: { id: string; stops: string[]; across?: boolean }[] = [
  { id: 'eq-graphite', stops: ['#5b657c', '#3a4257', '#2a3042'] },
  { id: 'eq-steel', stops: ['#eef2f8', '#b9c3d4', '#8c98ae'] },
  { id: 'eq-steel-x', stops: ['#99a5ba', '#eef2f8', '#8592a9'], across: true },
  { id: 'eq-white', stops: ['#ffffff', '#f3f6fb', '#d3dce9'] },
  { id: 'eq-white-x', stops: ['#eaf0f7', '#ffffff', '#c6d2e2'], across: true },
  { id: 'eq-glass', stops: ['#d3ecf7', '#f4fbfe', '#b7dbeb'], across: true },
  { id: 'eq-water', stops: ['#7fd0f7', '#3f9fe2', '#2c7fc6'] },
  { id: 'eq-feed', stops: ['#9be0a8', '#4fb878', '#31935f'] },
  { id: 'eq-green-x', stops: ['#4fa56f', '#7fd49a', '#2c7a4c'], across: true },
  { id: 'eq-kraft', stops: ['#f3e3bd', '#e2c992', '#c6a767'], across: true },
  { id: 'eq-gold', stops: ['#ffe08a', '#f0b33c', '#c98518'] },
  { id: 'eq-screen', stops: ['#1f4d49', '#12302f'] },
  { id: 'eq-hood', stops: ['#8b97ae', '#535d74', '#3a4257'] },
];

const Gradients = ({ use }: { use: string[] }) => (
  <defs>
    {GRADIENTS.filter(({ id }) => use.includes(id)).map(({ id, stops, across }) => (
      <linearGradient key={id} id={id} x1="0" y1="0" x2={across ? 1 : 0} y2={across ? 0 : 1}>
        {stops.map((color, i) => <stop key={i} offset={i / (stops.length - 1)} stopColor={color} />)}
      </linearGradient>
    ))}
  </defs>
);

const DARK = '#232a3b';
const STEEL = '#67748c';

const Led = ({ x, y, on, r = 1.8 }: { x: number; y: number; on: boolean; r?: number }) => (
  <>
    {on && <circle cx={x} cy={y} r={r * 2.1} fill="#5df08a" opacity={0.35} />}
    <circle cx={x} cy={y} r={r} fill={on ? '#36d46c' : '#9aa6b8'} />
  </>
);

/** Лампа. 0,0 – точка подвеса сверху по центру */
export const LampFigure = ({ type, on, color }: { type: string; on: boolean; color: string }) => {
  const glow = on ? color : '#8a94a6';
  return (
    <g strokeLinejoin="round">
      <Gradients use={['eq-graphite', 'eq-hood', 'eq-white', 'eq-steel']} />
      <path d="M -30 0 L -34 19 M -30 0 L -22 19 M 30 0 L 34 19 M 30 0 L 22 19" stroke={STEEL} strokeWidth={1.1} />
      <circle cx={-30} cy={1} r={2} fill="#c9d2e0" stroke={STEEL} strokeWidth={0.8} />
      <circle cx={30} cy={1} r={2} fill="#c9d2e0" stroke={STEEL} strokeWidth={0.8} />
      {type === 'hps' ? (
        <>
          <rect x={-10} y={9} width={20} height={11} rx={3} fill="url(#eq-graphite)" stroke={DARK} strokeWidth={1.2} />
          <path d="M -6 12 V 18 M -2 12 V 18 M 2 12 V 18 M 6 12 V 18" stroke="#8793a9" strokeWidth={1} strokeLinecap="round" />
          {on && <ellipse cy={39} rx={34} ry={10} fill={color} opacity={0.4} />}
          <path d="M -17 19 Q 0 16 17 19 Q 39 26 46 38 Q 0 42 -46 38 Q -39 26 -17 19 Z" fill="url(#eq-hood)" stroke={DARK} strokeWidth={1.3} />
          <path d="M -15 22 Q -31 27 -38 35" stroke="#fff" strokeWidth={2.6} strokeLinecap="round" fill="none" opacity={0.5} />
          <ellipse cy={38} rx={44} ry={4.4} fill="#e8edf5" stroke={DARK} strokeWidth={1.1} />
          <rect x={-17} y={34.6} width={34} height={7} rx={3.5} fill={glow} stroke={mix(glow, '#6b3d00', 0.5)} strokeWidth={1} />
          <path d="M -12 36.8 H 8" stroke="#fff" strokeWidth={1.8} strokeLinecap="round" opacity={0.85} />
        </>
      ) : type === 'fluorescent' ? (
        <>
          <path d="M -47 16 Q 0 13 47 16 L 55 28 H -55 Z" fill="url(#eq-white)" stroke={STEEL} strokeWidth={1.3} />
          <path d="M -44 19 H 20" stroke="#fff" strokeWidth={2} strokeLinecap="round" />
          {[29, 36].map((y) => (
            <g key={y}>
              {on && <rect x={-50} y={y - 3} width={100} height={10} rx={5} fill={color} opacity={0.5} />}
              <rect x={-47} y={y - 1} width={94} height={5.6} rx={2.8} fill={glow} stroke="#8fb0c4" strokeWidth={0.9} />
              <path d={`M -40 ${y + 0.9} H 30`} stroke="#fff" strokeWidth={1.4} strokeLinecap="round" />
              <rect x={-51} y={y - 1.6} width={6} height={6.8} rx={1.6} fill="url(#eq-steel)" stroke={STEEL} strokeWidth={0.9} />
              <rect x={45} y={y - 1.6} width={6} height={6.8} rx={1.6} fill="url(#eq-steel)" stroke={STEEL} strokeWidth={0.9} />
            </g>
          ))}
        </>
      ) : (
        <>
          {/* Рёбра охлаждения, корпус и диоды */}
          <path d={Array.from({ length: 14 }, (_, i) => `M ${-39 + i * 6} 14 V 19`).join(' ')} stroke="#7a859c" strokeWidth={2.6} strokeLinecap="round" />
          <rect x={-54} y={17} width={108} height={13} rx={5} fill="url(#eq-graphite)" stroke={DARK} strokeWidth={1.3} />
          <path d="M -48 20.4 H 26" stroke="#fff" strokeWidth={1.8} opacity={0.4} strokeLinecap="round" />
          <Led x={46} y={23} on={on} />
          {on && <rect x={-52} y={27} width={104} height={11} rx={5.5} fill={color} opacity={0.45} />}
          <rect x={-49} y={28} width={98} height={5.4} rx={2.7} fill={on ? mix(color, '#ffffff', 0.25) : '#aeb7c6'} stroke={DARK} strokeWidth={0.9} />
          {Array.from({ length: 12 }, (_, i) => (
            <circle key={i} cx={-44 + i * 8} cy={30.7} r={1.9} fill={on ? '#ffffff' : '#7f8a9e'} />
          ))}
        </>
      )}
    </g>
  );
};

/** Крыльчатка. 0,0 – центр. speed 0 – стоит, 1 – максимум */
export const FanFigure = ({ radius: r, speed }: { radius: number; speed: number }) => (
  <g>
    <Gradients use={['eq-steel', 'eq-graphite']} />
    <circle r={r} fill="url(#eq-steel)" stroke={STEEL} strokeWidth={1.3} />
    <circle r={r * 0.84} fill="#262d3e" />
    <g className={speed > 0 ? 'art-spin' : undefined} style={speed > 0 ? { animationDuration: `${(2.4 - speed * 1.9).toFixed(2)}s` } : undefined}>
      {[0, 72, 144, 216, 288].map((a) => (
        <g key={a} transform={`rotate(${a})`}>
          <path d={`M 0 0 C ${r * 0.1} ${-r * 0.5} ${r * 0.42} ${-r * 0.84} ${r * 0.62} ${-r * 0.5} C ${r * 0.7} ${-r * 0.3} ${r * 0.36} ${-r * 0.1} 0 0 Z`} fill="#8fc6e6" />
          <path d={`M ${r * 0.14} ${-r * 0.3} C ${r * 0.24} ${-r * 0.56} ${r * 0.42} ${-r * 0.72} ${r * 0.55} ${-r * 0.52}`} fill="none" stroke="#e4f5fd" strokeWidth={r * 0.06} strokeLinecap="round" />
        </g>
      ))}
    </g>
    {/* Защитная решётка */}
    <g fill="none" stroke="#f4f7fb" strokeWidth={r * 0.045} opacity={0.75}>
      <circle r={r * 0.62} /><circle r={r * 0.4} />
      <path d={[0, 60, 120].map((a) => { const x = Math.cos((a * Math.PI) / 180) * r * 0.84; const y = Math.sin((a * Math.PI) / 180) * r * 0.84; return `M ${-x} ${-y} L ${x} ${y}`; }).join(' ')} />
    </g>
    <circle r={r * 0.2} fill="url(#eq-steel)" stroke={STEEL} strokeWidth={0.9} />
    <path d={`M ${-r * 0.8} ${-r * 0.44} A ${r * 0.92} ${r * 0.92} 0 0 1 ${-r * 0.2} ${-r * 0.9}`} fill="none" stroke="#fff" strokeWidth={r * 0.08} strokeLinecap="round" />
  </g>
);

/** Бак для полива. 0,0 – центр дна */
export const TankFigure = ({ level, hasFertilizer }: { level: number; hasFertilizer: boolean }) => {
  const h = 46 * Math.max(0, Math.min(1, level));
  return (
    <g strokeLinejoin="round">
      <Gradients use={['eq-glass', 'eq-water', 'eq-feed', 'eq-steel', 'eq-graphite']} />
      <ellipse cy={1} rx={28} ry={4} fill="#1b2430" opacity={0.2} />
      <rect x={-22} y={-55} width={44} height={55} rx={9} fill="url(#eq-glass)" stroke="#5f93ad" strokeWidth={1.4} />
      {h > 1 && <rect x={-19} y={-3 - h} width={38} height={h} rx={Math.min(6.5, h / 2)} fill={hasFertilizer ? 'url(#eq-feed)' : 'url(#eq-water)'} />}
      {h > 6 && <ellipse cy={-1.5 - h} rx={17.5} ry={2.4} fill="#fff" opacity={0.6} />}
      {h > 14 && <g fill="#fff" opacity={0.6}><circle cx={6} cy={-10} r={1.6} /><circle cx={10} cy={-15} r={1.1} /><circle cx={3} cy={-17} r={0.9} /></g>}
      <path d="M -14.5 -47 V -13" stroke="#fff" strokeWidth={4} strokeLinecap="round" opacity={0.75} />
      {[-13, -22, -31, -40].map((y, i) => <path key={y} d={`M ${i % 2 ? 14 : 11} ${y} H 18.5`} stroke="#3c718c" strokeWidth={1.3} strokeLinecap="round" />)}
      <rect x={-13} y={-60} width={26} height={8} rx={3} fill="url(#eq-graphite)" stroke={DARK} strokeWidth={1.1} />
      <rect x={-7} y={-66} width={14} height={7} rx={2.4} fill={hasFertilizer ? '#4fb878' : '#3f9fe2'} stroke={hasFertilizer ? '#256b45' : '#1f5f93'} strokeWidth={1.1} />
      <path d="M -9 -57.6 H 4" stroke="#fff" strokeWidth={1.4} strokeLinecap="round" opacity={0.45} />
    </g>
  );
};

/** Увлажнитель. 0,0 – центр дна */
export const HumidifierFigure = ({ on, level }: { on: boolean; level: number }) => (
  <g strokeLinejoin="round">
    <Gradients use={['eq-white-x', 'eq-water', 'eq-graphite']} />
    {on && [0, 1, 2].map((i) => (
      <circle key={i} className="art-mist" cx={-3 + i * 3} cy={-36} r={5} fill="#ffffff" style={{ animationDelay: `${-i * 0.9}s` }} />
    ))}
    <ellipse cy={0.5} rx={16} ry={2.4} fill="#1b2430" opacity={0.2} />
    <path d="M -13 -2 Q -16 -18 -8 -28 Q 0 -34 8 -28 Q 16 -18 13 -2 Q 13 0 10 0 H -10 Q -13 0 -13 -2 Z" fill="url(#eq-white-x)" stroke="#8b9cb3" strokeWidth={1.2} />
    <rect x={-6.5} y={-22} width={13} height={14} rx={5} fill="#d5e6f0" stroke="#8fb0c4" strokeWidth={0.9} />
    {level > 0.02 && <rect x={-5.4} y={-9 - 12 * level} width={10.8} height={12 * level} rx={Math.min(4, 6 * level)} fill="url(#eq-water)" />}
    <path d="M -10 -21 Q -11.6 -14 -10.6 -8" fill="none" stroke="#fff" strokeWidth={2} strokeLinecap="round" />
    <path d="M -5 -30 L -3.4 -34.4 H 3.4 L 5 -30 Z" fill="url(#eq-graphite)" stroke={DARK} strokeWidth={0.9} />
    <Led x={0} y={-4.2} on={on} r={1.5} />
  </g>
);

/** Источник CO₂. 0,0 – центр дна */
export const Co2Figure = ({ bag, on }: { bag: boolean; on: boolean }) => (
  <g strokeLinejoin="round">
    <Gradients use={['eq-kraft', 'eq-gold', 'eq-green-x', 'eq-steel']} />
    {on && [0, 1, 2].map((i) => (
      <circle key={i} className="art-mist" cx={i * 4 - 4} cy={bag ? -44 : -72} r={2.6} fill="#eafff0" stroke="#8cc3a0" strokeWidth={0.7} style={{ animationDelay: `${-i * 0.8}s` }} />
    ))}
    <ellipse cy={0.5} rx={bag ? 18 : 16} ry={3} fill="#1b2430" opacity={0.2} />
    {bag ? (
      <>
        <path d="M -15 -2 Q -19 -20 -12 -32 L -13 -38 L 13 -38 L 12 -32 Q 19 -20 15 -2 Q 0 2 -15 -2 Z" fill="url(#eq-kraft)" stroke="#94743a" strokeWidth={1.3} />
        <path d="M -13 -38 H 13 L 12 -32 Q 0 -30 -12 -32 Z" fill="#fbf0d4" stroke="#94743a" strokeWidth={1} />
        <path d="M -10 -35 H 10" stroke="#b9924b" strokeWidth={1.1} strokeDasharray="2.4 2" />
        <path d="M -11 -28 Q -15 -16 -12.4 -6" fill="none" stroke="#fff" strokeWidth={2.2} strokeLinecap="round" opacity={0.6} />
      </>
    ) : (
      <>
        <path d="M 5 -62 H 12 Q 15 -62 15 -59 V -56" fill="none" stroke={STEEL} strokeWidth={2.4} strokeLinecap="round" />
        <rect x={-4.5} y={-65} width={9} height={9} rx={2} fill="url(#eq-gold)" stroke="#8a5a10" strokeWidth={1.1} />
        <rect x={-8} y={-70} width={16} height={5.4} rx={2.7} fill="#e2594c" stroke="#8c2720" strokeWidth={1.1} />
        <path d="M -13.5 -3 V -44 Q -13.5 -58 0 -58 Q 13.5 -58 13.5 -44 V -3 Q 13.5 0 10.5 0 H -10.5 Q -13.5 0 -13.5 -3 Z" fill="url(#eq-green-x)" stroke="#1d5534" strokeWidth={1.3} />
        <path d="M -13 -5.4 H 13" stroke="#1d5534" strokeWidth={1.4} opacity={0.5} />
        <path d="M -8.4 -46 V -33" stroke="#fff" strokeWidth={3} strokeLinecap="round" opacity={0.55} />
      </>
    )}
    <rect x={-10.5} y={-27} width={21} height={13} rx={3.4} fill="#fffefa" stroke={bag ? '#b9924b' : '#1d5534'} strokeWidth={0.8} />
    <text y={-17.4} textAnchor="middle" fontFamily="system-ui, sans-serif" fontSize={8.4} fontWeight={800} fill="#21582d">CO₂</text>
  </g>
);

/** Кондиционер. 0,0 – левый верхний угол */
export const CoolerFigure = ({ on }: { on: boolean }) => (
  <g strokeLinejoin="round">
    <Gradients use={['eq-white']} />
    {on && [10, 23, 36].map((x, i) => (
      <path key={x} className="art-breeze" d={`M ${x} 27 q 4 5 0 10 q -4 5 0 10`} stroke="#62b8ec" strokeWidth={2.4} strokeLinecap="round" fill="none" style={{ animationDelay: `${-i * 0.5}s` }} />
    ))}
    <rect y={0.6} x={0.4} width={45.4} height={22} rx={6} fill="url(#eq-white)" stroke="#8b9cb3" strokeWidth={1.3} />
    <path d="M 5 4.6 H 30" stroke="#fff" strokeWidth={2} strokeLinecap="round" />
    <path d="M 1.4 13.6 H 44.8" stroke="#c0ccdc" strokeWidth={1} />
    <path d="M 5 18.4 H 41" stroke="#4c5871" strokeWidth={3.4} strokeLinecap="round" />
    <path d="M 7 17.6 H 39" stroke="#8e9cb4" strokeWidth={1} strokeLinecap="round" />
    <rect x={30} y={5.4} width={11.6} height={5.6} rx={2.8} fill="#1f3f4a" />
    <text x={34.6} y={9.7} textAnchor="middle" fontFamily="system-ui, sans-serif" fontSize={4.4} fontWeight={800} fill="#8fe8ff">18°</text>
    <Led x={39.2} y={8.2} on={on} r={1} />
  </g>
);

/** Табло датчиков. 0,0 – левый верхний угол */
export const SensorFigure = ({ lines }: { lines: string[] }) => (
  <g>
    <Gradients use={['eq-white', 'eq-screen']} />
    <rect width={42} height={7 + lines.length * 11} rx={5.5} fill="url(#eq-white)" stroke="#8b9cb3" strokeWidth={1.1} />
    <rect x={3} y={3} width={36} height={1 + lines.length * 11} rx={3.4} fill="url(#eq-screen)" />
    <path d="M 6 5 H 18" stroke="#fff" strokeWidth={1} strokeLinecap="round" opacity={0.3} />
    {lines.map((line, i) => (
      <text key={i} x={21} y={12 + i * 11} textAnchor="middle" fontFamily="system-ui, sans-serif" fontSize={9} fontWeight={800} fill={i % 2 ? '#8fdcff' : '#b6f59a'}>{line}</text>
    ))}
  </g>
);

/** Таймер света. 0,0 – центр */
export const TimerFigure = ({ hour }: { hour: number }) => (
  <g>
    <Gradients use={['eq-gold', 'eq-white']} />
    <circle r={13} fill="url(#eq-gold)" stroke="#8a5a10" strokeWidth={1.2} />
    <circle r={10} fill="url(#eq-white)" stroke="#c98518" strokeWidth={0.8} />
    {Array.from({ length: 12 }, (_, i) => <path key={i} d={`M 0 -8.6 V ${i % 3 ? -7.9 : -6.8}`} transform={`rotate(${i * 30})`} stroke="#4c5871" strokeWidth={i % 3 ? 0.8 : 1.4} strokeLinecap="round" />)}
    <path d="M 0 0 V -4.8" transform={`rotate(${(hour % 12) * 30})`} stroke="#2f384c" strokeWidth={2.1} strokeLinecap="round" />
    <path d="M 0 1.6 V -7" stroke="#e2594c" strokeWidth={1.2} strokeLinecap="round" />
    <circle r={1.4} fill="#e2594c" />
    <path d="M -8.4 -7.6 A 11.4 11.4 0 0 1 -2 -11.2" fill="none" stroke="#fff" strokeWidth={1.5} strokeLinecap="round" opacity={0.85} />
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

export const OutdoorBackdrop = ({ night, season, weather, view }: { night: boolean; season: Season; weather: WeatherKind; view?: string }) => {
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
      {view ? (
        <ViewLayer id={view} near={shade(ground.near)} night={night} tint={(c) => shade(mix(c, dull ? '#aab6bf' : season === 'winter' ? '#f3f8fb' : c, 0.3))} />
      ) : (
        <>
          <path d="M 0 190 Q 70 138 160 178 Q 250 132 400 176 L 400 300 L 0 300 Z" fill={shade(ground.far)} />
          <path d="M 0 212 Q 120 180 230 206 Q 320 186 400 206 L 400 300 L 0 300 Z" fill={shade(ground.near)} />
        </>
      )}
      <rect y={238} width={400} height={62} fill={shade(ground.soil)} />
      <path d="M 0 238 q 10 -7 20 0 t 20 0 t 20 0 t 20 0 t 20 0 t 20 0 t 20 0 t 20 0 t 20 0 t 20 0 t 20 0 t 20 0 t 20 0 t 20 0 t 20 0 t 20 0 t 20 0 t 20 0 t 20 0 t 20 0 L 400 244 L 0 244 Z" fill={shade(ground.grass)} />
      {weather === 'fog' && [96, 140, 186].map((y, i) => (
        <rect key={y} x={i % 2 ? 40 : -30} y={y} width={390} height={26} rx={13} fill={shade('#eef2f4')} opacity={0.6} />
      ))}
      {(weather === 'rain' || weather === 'snow') && <Precipitation snow={weather === 'snow'} />}
    </g>
  );
};
