import { Shot } from './Shot';

// Модели прессов сделаны по фотографиям настоящих. 0,0 – середина, рисунок помещается в рамку -60…60.

interface PressFigureProps {
  id: string;
  /** Между плитами лежит мешок на бумаге */
  loaded?: boolean;
  /** Плиты сжаты */
  closed?: boolean;
  /** Сколько розина вытекает, 0–1. Течь он начинает, когда плиты уже сомкнулись */
  flow?: number;
  /** Плиты нагреты, пульт светится */
  hot?: boolean;
  /** Надпись на экране пульта */
  screen?: string;
}

/** Плиты сходятся CLOSE_MS, ещё через WAIT_MS появляется розин и течёт FLOW_MS */
const CLOSE_MS = 1000;
const WAIT_MS = 600;
const FLOW_MS = 2400;
/** Весь отжим: в конце плиты ещё немного остаются сжатыми */
export const PRESS_MS = CLOSE_MS + WAIT_MS + FLOW_MS + 400;

/** k – масштаб, lift – ход нижней плиты, gap – середина между плитами, panel – экран пульта, edge – передний край плиты слева направо, drop – длина свисающей бумаги */
const PRESSES = {
  neo: { half: 1.38, k: 43.5, lift: 8.8, gap: { x: 2, y: -22, rx: 19, ry: 8 }, panel: { x: -38.4, y: 10.2 }, edge: [-15.6, -18, 11.4, -15.7], drop: 9, puddle: [0, -19] },
  basilisk: { half: 1.62, k: 37, lift: 14.2, gap: { x: -4, y: -18, rx: 26, ry: 11 }, panel: { x: 37.2, y: 12.2 }, edge: [-25, -8, 11.6, -6.5], drop: 10, puddle: [-4.4, -11] },
};

/** Насколько каждый потёк длиннее или короче остальных */
const STREAMS = [0.5, 0.82, 0.6, 1, 0.7, 0.92, 0.46];

/**
 * Натёкший розин в координатах края плиты: x вдоль края, y вниз.
 * Чем больше выход, тем шире и длиннее потёки
 */
const getSpill = (flow: number, edge: number, drop: number) => {
  const width = edge * (0.32 + 0.62 * flow);
  const left = (edge - width) / 2;
  const step = width / STREAMS.length;
  const drips = STREAMS.map((share, i) => ({ x: left + step * (i + 0.5), y: drop * (0.12 + 0.88 * flow) * share }));
  const contour = drips.map(({ x, y }, i) => {
    const valley = i < drips.length - 1 ? Math.min(y, drips[i + 1].y) * 0.42 : 0;
    const r = step * 0.36;
    return `C ${x - r} ${y * 0.6} ${x - r} ${y} ${x} ${y} C ${x + r} ${y} ${x + r} ${y * 0.6} ${x + step / 2} ${valley}`;
  }).join(' ');
  return { drips, path: `M ${left} 0 ${contour} Z`, step };
};

export const PressFigure = ({ id, loaded = false, closed = false, flow = 0, hot = false, screen = '' }: PressFigureProps) => {
  const name = id === 'press-basilisk' ? 'basilisk' : 'neo';
  const { half, k, lift, gap, panel, edge: [x1, y1, x2, y2], drop, puddle } = PRESSES[name];
  const layer = (part: string) => <Shot name={`${name}-${part}`} half={half} k={k} />;
  const moving = { transform: `translateY(${closed ? -lift : 0}px)`, transition: `transform ${CLOSE_MS}ms ease-in-out` };
  const flowing = flow > 0;
  const spill = getSpill(flow, x2 - x1, drop);
  const spread = 0.35 + 0.65 * flow;
  return (
    <g>
      <defs>
        <radialGradient id="press-heat">
          <stop offset="0" stopColor="#ff8a2a" stopOpacity={0.75} />
          <stop offset="1" stopColor="#ff5a1a" stopOpacity={0} />
        </radialGradient>
        <linearGradient id="press-rosin" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#b86c10" />
          <stop offset="0.45" stopColor="#e8a02a" stopOpacity={0.94} />
          <stop offset="1" stopColor="#c67d18" />
        </linearGradient>
      </defs>
      {layer('back')}
      {/* Шток «Василиска» выходит из цилиндра, а плита с колоннами стоит перед ним */}
      {name === 'basilisk' && <><g style={moving}>{layer('ram')}</g>{layer('front')}</>}
      <g style={moving}>
        {layer('move')}
        <g style={{ opacity: loaded ? 1 : 0, transition: 'opacity 0.3s' }}>
          {layer('charge')}
          {/* Лужица вокруг мешка видна, когда плиты снова разошлись */}
          <g style={{ opacity: flowing && !closed ? 1 : 0, transition: flowing ? 'opacity 0.3s 0.2s' : undefined }}>
            <g transform={`translate(${puddle[0]} ${puddle[1]}) scale(${spread}) translate(${-puddle[0]} ${-puddle[1]})`}>{layer('puddle')}</g>
          </g>
        </g>
      </g>
      {layer('top')}
      {flowing && (
        <g style={moving}>
          <g transform={`matrix(1 ${(y2 - y1) / (x2 - x1)} 0 1 ${x1} ${y1})`}>
            <g style={{ animation: `press-flow ${FLOW_MS}ms cubic-bezier(.25,.45,.45,1) ${CLOSE_MS + WAIT_MS}ms backwards` }}>
              <path d={spill.path} fill="url(#press-rosin)" stroke="#9a5a0c" strokeWidth={0.35} strokeOpacity={0.6} />
              {spill.drips.map(({ x, y }) => (
                <path key={x} d={`M ${x - spill.step * 0.12} ${y * 0.35} V ${y * 0.74}`} stroke="#fff3cf" strokeWidth={spill.step * 0.13} strokeLinecap="round" opacity={0.75} />
              ))}
            </g>
          </g>
        </g>
      )}
      {name === 'neo' && layer('front')}
      <ellipse cx={gap.x} cy={gap.y} rx={gap.rx} ry={gap.ry} fill="url(#press-heat)" style={{ opacity: hot ? (closed ? 0.45 : 1) : 0, transition: 'opacity 0.8s' }} />
      {name === 'basilisk' && hot && <circle cx={panel.x} cy={panel.y} r={4.6} fill="#2a1408" />}
      {(name === 'neo' || hot) && (
        <text x={panel.x} y={panel.y} textAnchor="middle" dominantBaseline="central" fontSize={name === 'neo' ? 5.4 : 3.6} fontWeight={800} fontFamily="system-ui, sans-serif" fill={hot ? '#ffb15c' : '#0d3a40'}>{screen}</text>
      )}
    </g>
  );
};
