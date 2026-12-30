import { ink, mix, OUTLINE, rnd } from '../Art/artUtils';

const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const STONE = '#a9b1b8';

const Glow = ({ x = 0, y, r, color = '#ffd873' }: { x?: number; y: number; r: number; color?: string }) => (
  <g fill={color}><circle cx={x} cy={y} r={r} opacity={0.18} /><circle cx={x} cy={y} r={r * 0.6} opacity={0.3} /></g>
);

/** Забор во всю ширину картинки, за растениями */
export const FenceLayer = ({ id }: { id: string }) => (
  <g strokeLinejoin="round" strokeLinecap="round">
    {id === 'fence-picket' && (
      <g fill="#fffdf6" stroke="#b9ad97" strokeWidth={1.1}>
        <rect x={-4} y={217} width={408} height={5} /><rect x={-4} y={233} width={408} height={5} />
        {range(27).map((i) => <path key={i} d={`M ${i * 15.4 - 4} 246 V 211 L ${i * 15.4 + 0.6} 204 L ${i * 15.4 + 5.2} 211 V 246 Z`} />)}
      </g>
    )}
    {id === 'fence-wattle' && (
      <g fill="none">
        {range(6).flatMap((row) => [['#5f4023', 7.4], [row % 2 ? '#a97443' : '#bf8950', 5]].map(([color, w]) => (
          <path key={`${row}${color}`} d={`M -10 ${212 + row * 6} ${range(11).map((i) => `q 10 ${(i + row) % 2 ? 5 : -5} 20 0 q 10 ${(i + row) % 2 ? -5 : 5} 20 0`).join(' ')}`} stroke={color as string} strokeWidth={w as number} />
        )))}
        {range(11).map((i) => <g key={i}><path d={`M ${i * 40} 248 V ${203 - (i % 3) * 2}`} stroke="#5f4023" strokeWidth={6.6} /><path d={`M ${i * 40} 248 V ${203 - (i % 3) * 2}`} stroke="#8f6136" strokeWidth={4.2} /></g>)}
      </g>
    )}
    {id === 'fence-hedge' && (
      <>
        <path d={`M -6 248 V 212 ${range(21).map(() => 'q 10 -13 20 0').join(' ')} V 248 Z`} fill="#4f9648" stroke={OUTLINE} strokeWidth={1.3} />
        {range(80).map((i) => <circle key={i} cx={rnd(i) * 400} cy={214 + rnd(i + 90) * 30} r={2.6 + rnd(i + 7) * 2} fill={i % 3 ? '#3f8340' : '#74b95f'} opacity={0.8} />)}
        {range(18).map((i) => <circle key={i} cx={10 + i * 22.5} cy={216 + rnd(i + 30) * 22} r={2.7} fill={i % 2 ? '#fff' : '#f7a3bf'} stroke="#a5536f" strokeWidth={0.5} />)}
      </>
    )}
    {id === 'fence-iron' && (
      <g fill="none" stroke="#2b3340" strokeWidth={2}>
        <path d="M 0 210 H 400 M 0 238 H 400" strokeWidth={2.8} />
        {range(34).map((i) => <path key={i} d={`M ${i * 12 + 2} 246 V 203 m -2.4 3 l 2.4 -6 l 2.4 6 Z`} fill="#2b3340" strokeWidth={1.6} />)}
        {range(17).map((i) => <circle key={i} cx={i * 24 + 8} cy={224} r={4.4} stroke="#c69a3c" strokeWidth={1.5} />)}
        {[2, 134, 266, 398].map((x) => <g key={x}><rect x={x - 5} y={204} width={10} height={44} fill={STONE} stroke="#5f6972" strokeWidth={1.2} /><circle cx={x} cy={200} r={4.6} fill="#c3cad0" stroke="#5f6972" strokeWidth={1.2} /></g>)}
      </g>
    )}
  </g>
);

const FLOWER_COLORS = ['#f2739c', '#ffd34e', '#ffffff', '#b583e8'];

/** Дорожка перед растениями */
export const PathLayer = ({ id }: { id: string }) => (
  <g strokeLinejoin="round">
    {id === 'path-stone' && range(26).map((i) => {
      const row = i % 2;
      const color = mix('#9aa4ab', '#d3d5cf', rnd(i + 4));
      return <ellipse key={i} cx={i * 16 + rnd(i) * 5 - 2} cy={row ? 293 : 281} rx={9.4 + rnd(i + 20) * 3} ry={4.6} fill={color} stroke={ink(color)} strokeWidth={0.9} />;
    })}
    {id === 'path-planks' && (
      <g stroke="#6d4525" strokeWidth={1.1}>
        <rect x={-4} y={274} width={408} height={30} fill="#7f5228" />
        {range(19).map((i) => <path key={i} d={`M ${i * 23 - 14} 275 h 21 l -3 24 h -21 Z`} fill={mix('#c58c52', '#dcab73', rnd(i))} />)}
        <g fill="#6d4525" stroke="none">{range(19).map((i) => <g key={i}><circle cx={i * 23 - 4} cy={279} r={1} /><circle cx={i * 23 - 6.4} cy={295} r={1} /></g>)}</g>
      </g>
    )}
    {id === 'path-flowers' && (
      <>
        <path d={`M -5 304 V 278 ${range(41).map(() => 'l 5 -5 l 5 5').join(' ')} V 304 Z`} fill="#6fb84f" stroke="#40752f" strokeWidth={1} />
        {range(30).map((i) => {
          const color = FLOWER_COLORS[i % 4];
          return <g key={i} transform={`translate(${i * 13.6 + rnd(i) * 6} ${281 + rnd(i + 40) * 14})`}>{[0, 72, 144, 216, 288].map((a) => <circle key={a} cx={2.4} r={1.9} transform={`rotate(${a})`} fill={color} stroke={ink(color)} strokeWidth={0.35} />)}<circle r={1.5} fill={color === '#ffd34e' ? '#e8842c' : '#ffcf3f'} /></g>;
        })}
      </>
    )}
    {id === 'path-mosaic' && (
      <g strokeWidth={0.9}>
        <rect x={-4} y={273} width={408} height={31} fill="#f3e7cc" stroke="#9a7f55" />
        {range(102).map((i) => {
          const color = ['#2f86a8', '#f0b440', '#5fb3b8', '#d9644a'][(i + Math.floor(i / 34)) % 4];
          return <rect key={i} x={(i % 34) * 12 + 0.8} y={275 + Math.floor(i / 34) * 8.6} width={10} height={6.8} rx={1.2} fill={color} stroke={ink(color)} strokeWidth={0.5} />;
        })}
      </g>
    )}
  </g>
);

/** Стена комнаты с гроубоксом, до плинтуса */
export const WallLayer = ({ id }: { id: string }) => (
  <g>
    {id === 'wall-brick' && (
      <>
        <rect width={400} height={235} fill="#e3cdb7" />
        {range(18).flatMap((row) => range(14).map((i) => <rect key={`${row}-${i}`} x={i * 31 - (row % 2 ? 26 : 10)} y={row * 13.2 + 1} width={29} height={11.2} rx={1.6} fill={mix('#bb6248', '#d28563', rnd(row * 14 + i))} />))}
      </>
    )}
    {id === 'wall-tile' && (
      <>
        <rect width={400} height={235} fill="#c4d3d6" />
        {range(9).flatMap((row) => range(15).map((i) => <rect key={`${row}-${i}`} x={i * 27 + 1} y={row * 26.4 + 1} width={25} height={24.4} rx={2.4} fill={(row === 4) ? '#7cc4b4' : mix('#ffffff', '#eaf3f4', rnd(row * 15 + i))} />))}
      </>
    )}
    {id === 'wall-leaves' && (
      <>
        <rect width={400} height={235} fill="#dcecd2" />
        {range(60).map((i) => (
          <g key={i} transform={`translate(${(i % 10) * 42 + (Math.floor(i / 10) % 2 ? 22 : 2)} ${Math.floor(i / 10) * 40 + 24}) rotate(${rnd(i) * 70 - 35})`}>
            <path d="M 0 14 Q -1 0 0 -14" stroke="#76a865" strokeWidth={1.4} fill="none" />
            {[-8, -1, 6].map((y) => <path key={y} d={`M 0 ${y + 4} Q -11 ${y + 2} -11 ${y - 6} Q -1 ${y - 5} 0 ${y + 4} Q 11 ${y + 2} 11 ${y - 6} Q 1 ${y - 5} 0 ${y + 4} Z`} fill={i % 2 ? '#94c281' : '#aed39c'} />)}
          </g>
        ))}
      </>
    )}
    {id === 'wall-loft' && (
      <>
        <rect width={400} height={235} fill="#454b57" />
        {range(24).map((i) => <circle key={i} cx={rnd(i) * 400} cy={rnd(i + 60) * 230} r={16 + rnd(i + 5) * 24} fill={i % 2 ? '#4f5663' : '#3d434e'} opacity={0.6} />)}
        <path d="M 0 78 H 400 M 0 156 H 400 M 80 0 V 235 M 200 0 V 235 M 320 0 V 235" stroke="#333842" strokeWidth={1.4} />
        <path d="M 0 16 H 400" stroke="#2a2e36" strokeWidth={8} /><path d="M 0 16 H 400" stroke="#c07a45" strokeWidth={5.4} /><path d="M 0 14.6 H 400" stroke="#f0b98a" strokeWidth={1.2} />
      </>
    )}
  </g>
);

export const RugLayer = ({ id }: { id: string }) => {
  const shape = 'M 62 283 H 338 L 366 299 H 34 Z';
  return (
    <g strokeLinejoin="round">
      {id === 'rug-stripes' && (
        <>
          <path d={shape} fill="#fbf0d8" stroke="#8c6a4a" strokeWidth={1.2} />
          {range(9).map((i) => <path key={i} d={`M ${72 + i * 30} 283.6 h 14 l ${(i - 4) * 3.4 + 1} 15 h -16 Z`} fill={['#d9644a', '#3f8fa8', '#f0b440'][i % 3]} />)}
        </>
      )}
      {id === 'rug-grass' && <path d={`M 34 299 ${range(33).map((i) => `L ${42 + i * 9.8} ${i % 2 ? 287 : 281}`).join(' ')} L 366 299 Z`} fill="#79c257" stroke="#40752f" strokeWidth={1.2} />}
      {id === 'rug-persian' && (
        <>
          <path d={shape} fill="#9e2f35" stroke="#5a1a20" strokeWidth={1.3} /><path d="M 72 285.4 H 328 L 350 296.8 H 50 Z" fill="none" stroke="#f0c35c" strokeWidth={1.6} />
          {range(9).map((i) => <path key={i} d={`M ${76 + i * 31} 291 l 10 -4 l 10 4 l -10 4 Z`} fill={i % 2 ? '#2f6f8c' : '#f0c35c'} stroke="#5a1a20" strokeWidth={0.7} />)}
          <path d="M 62 283 L 34 299 M 338 283 L 366 299" stroke="#f3dfb4" strokeWidth={4} strokeDasharray="1.4 1.8" />
        </>
      )}
    </g>
  );
};

const LIGHTS = ['#ff6b5e', '#ffd34e', '#5fd08a', '#5db4ea', '#c98bf0'];

/** Гирлянда у верхнего края */
export const GarlandLayer = ({ id, night }: { id: string; night: boolean }) => {
  const points = range(5).flatMap((s) => [0.17, 0.5, 0.83].map((t) => ({ x: (s + t) * 80, y: 3 + 2 * t * (1 - t) * 20 })));
  return (
    <g strokeLinejoin="round" pointerEvents="none">
      <path d={`M 0 3 ${range(5).map((s) => `Q ${s * 80 + 40} 23 ${s * 80 + 80} 3`).join(' ')}`} fill="none" stroke="#4b4136" strokeWidth={1.5} />
      {id === 'garland-flags' && points.map(({ x, y }, i) => <path key={i} d={`M ${x - 8} ${y - 1} L ${x + 8} ${y - 1} L ${x} ${y + 14} Z`} fill={LIGHTS[i % 5]} stroke={ink(LIGHTS[i % 5])} strokeWidth={0.9} />)}
      {(id === 'garland-warm' || id === 'garland-color') && points.map(({ x, y }, i) => {
        const color = id === 'garland-warm' ? '#ffd873' : LIGHTS[i % 5];
        return <g key={i}><g className="art-breeze" style={{ animationDelay: `${-(i % 4) * 0.4}s` }}><Glow x={x} y={y + 6} r={night ? 13 : 9} color={color} /></g><rect x={x - 2} y={y - 1} width={4} height={4} fill="#4b4136" /><ellipse cx={x} cy={y + 6} rx={3.4} ry={4.4} fill={color} stroke={ink(color)} strokeWidth={0.8} /></g>;
      })}
      {id === 'garland-stars' && points.map(({ x, y }, i) => {
        const [drop, size] = [[6, 5.4], [15, 7], [9, 4.4]][i % 3];
        const star = range(10).map((k) => { const r = k % 2 ? size * 0.45 : size; const a = (k * Math.PI) / 5 - Math.PI / 2; return `${(r * Math.cos(a)).toFixed(1)},${(r * Math.sin(a)).toFixed(1)}`; }).join(' ');
        return <g key={i} transform={`translate(${x} ${y})`}><path d={`M 0 -1 V ${drop}`} stroke="#8a7a5a" strokeWidth={0.8} /><g transform={`translate(0 ${drop + size * 0.8})`}><g className="art-breeze" style={{ animationDelay: `${-(i % 5) * 0.5}s` }}><Glow y={0} r={night ? 15 : 9} color="#ffe58a" /></g><polygon points={star} fill="#ffd84d" stroke="#a9781a" strokeWidth={0.9} /></g></g>;
      })}
      {id === 'garland-newyear' && points.map(({ x, y }, i) => {
        const color = LIGHTS[i % 5];
        return (
          <g key={i}>
            <path d={`M ${x - 12} ${y - 1} q 6 -4 12 0 q 6 4 12 0`} fill="none" stroke="#2f7a42" strokeWidth={5} strokeDasharray="1.6 1.1" />
            {i % 3 === 1
              ? <g transform={`translate(${x} ${y + 12})`} stroke="#8fc4e8" strokeWidth={3.2}><path d="M 0 -12 V -7" strokeWidth={0.8} />{[0, 60, 120].map((a) => <path key={a} d="M 0 -7 V 7 M -2.4 -5 L 0 -3 L 2.4 -5 M -2.4 5 L 0 3 L 2.4 5" transform={`rotate(${a})`} fill="none" />)}{[0, 60, 120].map((a) => <path key={`w${a}`} d="M 0 -7 V 7 M -2.4 -5 L 0 -3 L 2.4 -5 M -2.4 5 L 0 3 L 2.4 5" transform={`rotate(${a})`} fill="none" stroke="#fff" strokeWidth={1.6} />)}</g>
              : <g><g className="art-breeze" style={{ animationDelay: `${-(i % 4) * 0.4}s` }}><Glow x={x} y={y + 9} r={night ? 14 : 9} color={color} /></g><rect x={x - 1.8} y={y + 1.4} width={3.6} height={3} fill="#c79a3a" /><circle cx={x} cy={y + 9} r={5} fill={color} stroke={ink(color)} strokeWidth={0.9} /><circle cx={x - 1.6} cy={y + 7.4} r={1.4} fill="#fff" opacity={0.8} /></g>}
          </g>
        );
      })}
      {id === 'garland-peppers' && points.map(({ x, y }, i) => {
        const color = ['#e23c2c', '#f08a24', '#e23c2c', '#f0c52e', '#4f9a3c'][i % 5];
        return <g key={i} transform={`translate(${x} ${y}) rotate(${i % 2 ? 12 : -12})`}><path d="M 0 -1 V 3" stroke="#3f7f35" strokeWidth={2} /><path d="M -4.4 3 Q 0 0.4 4.4 3 Q 5 11 -1.6 18 Q -1 11 -4.4 3 Z" fill={color} stroke={ink(color)} strokeWidth={0.9} /><path d="M -2 5 Q -1.4 8 -0.6 10" fill="none" stroke="#fff" strokeWidth={1.2} opacity={0.6} /></g>;
      })}
      {id === 'garland-paper' && points.filter((_, i) => i % 3 !== 1).map(({ x, y }, i) => {
        const color = ['#e8564a', '#f6b13d', '#f48fb1'][i % 3];
        return <g key={i} transform={`translate(${x} ${y + 11})`}>{night && <Glow y={0} r={20} color={color} />}<path d="M 0 -11 V -8 M 0 8 V 15" stroke={ink(color)} strokeWidth={1.4} /><ellipse rx={9.4} ry={8.4} fill={night ? mix(color, '#fff0b0', 0.3) : color} stroke={ink(color)} strokeWidth={0.9} /><path d="M -4 -7.4 Q -7 0 -4 7.4 M 4 -7.4 Q 7 0 4 7.4 M 0 -8 V 8" fill="none" stroke={ink(color)} strokeWidth={0.6} opacity={0.6} /><rect x={-4} y={-9.6} width={8} height={2.6} rx={1} fill="#4b4136" /><rect x={-4} y={7} width={8} height={2.6} rx={1} fill="#4b4136" /></g>;
      })}
    </g>
  );
};

/** Вид за садом вместо обычных холмов. Цвета приходят уже с поправкой на ночь и время года */
export const ViewLayer = ({ id, tint, near, night }: { id: string; tint: (color: string) => string; near: string; night: boolean }) => (
  <g strokeLinejoin="round">
    {id === 'view-mountains' && (
      <>
        <path d="M -10 214 L 40 150 L 84 186 L 128 134 L 190 196 L 236 140 L 300 196 L 344 146 L 410 206 V 240 H -10 Z" fill={tint('#b4c4d8')} />
        <path d="M -10 226 L 58 118 L 104 172 L 160 88 L 232 186 L 276 116 L 330 178 L 366 136 L 410 190 V 244 H -10 Z" fill={tint('#7f95b3')} />
        <path d="M 160 88 L 232 186 L 276 116 L 330 178 L 366 136 L 410 190 V 244 H 200 Z" fill={tint('#6c82a2')} opacity={0.55} />
        <path d="M 58 118 L 76 140 L 66 137 L 58 146 L 50 137 L 44 141 Z M 160 88 L 184 121 L 170 116 L 160 128 L 150 115 L 139 120 Z M 276 116 L 296 139 L 284 136 L 276 145 L 268 136 L 261 139 Z M 366 136 L 381 153 L 371 151 L 364 157 L 354 150 Z" fill={tint('#ffffff')} />
        <path d="M 0 216 Q 120 192 230 212 Q 320 196 400 212 V 300 H 0 Z" fill={near} />
        {range(22).map((i) => <path key={i} d={`M ${i * 19 + rnd(i) * 8} ${200 + rnd(i + 2) * 7} l 7 24 h -14 Z`} fill={tint(i % 2 ? '#3f7a4c' : '#4f8f58')} />)}
      </>
    )}
    {id === 'view-sea' && (
      <>
        <path d="M 236 160 Q 262 128 292 146 Q 318 134 344 160 Z" fill={tint('#7fae7c')} />
        <rect y={158} width={400} height={82} fill={tint('#4aa9d2')} /><rect y={158} width={400} height={16} fill={tint('#79c5e2')} opacity={0.7} />
        {range(20).map((i) => <path key={i} d={`M ${rnd(i) * 390} ${168 + rnd(i + 9) * 44} q 5 -3.4 10 0 t 10 0`} stroke={tint('#e4f7ff')} strokeWidth={1.5} strokeLinecap="round" fill="none" opacity={0.85} />)}
        <g stroke={tint('#5a4632')} strokeWidth={1.1}><path d="M 84 180 H 130 L 122 191 H 92 Z" fill={tint('#b8613f')} /><path d="M 106 178 V 132" strokeWidth={2} /><path d="M 109 134 L 131 175 H 109 Z M 103 142 V 175 H 86 Z" fill={tint('#fffaf0')} /></g>
        <path d="M 0 222 Q 90 208 200 220 T 400 214 V 300 H 0 Z" fill={tint('#f1dba4')} /><path d="M 0 221 Q 90 207 200 219 T 400 213" fill="none" stroke={tint('#ffffff')} strokeWidth={3} opacity={0.85} />
      </>
    )}
    {id === 'view-lavender' && (
      <>
        <path d="M 0 182 Q 90 142 190 172 Q 290 140 400 172 V 240 H 0 Z" fill={tint('#94bf86')} />
        <rect y={184} width={400} height={60} fill={tint('#8ab06a')} />
        {range(15).map((i) => {
          const x = 200 + (i - 7) * 13;
          const end = 200 + (i - 7) * 62;
          return <path key={i} d={`M ${x - 4} 184 L ${end - 21} 244 H ${end + 21} L ${x + 4} 184 Z`} fill={tint(i % 2 ? '#8d6fcb' : '#a88ae0')} />;
        })}
        {range(90).map((i) => <circle key={i} cx={rnd(i) * 400} cy={196 + rnd(i + 33) * 46} r={1.7} fill={tint('#cdb6f5')} />)}
        <g stroke={tint('#7a5a3c')} strokeWidth={1.1}><rect x={286} y={156} width={36} height={28} fill={tint('#f6e4c0')} /><path d="M 280 158 L 304 140 L 328 158 Z" fill={tint('#cf6a48')} /><rect x={293} y={164} width={7} height={8} fill={night ? '#ffe28a' : tint('#7fa6bd')} /><rect x={307} y={167} width={8} height={17} fill={tint('#7a5a3c')} /></g>
        {[252, 262, 338, 349].map((x, i) => <ellipse key={x} cx={x} cy={170 - (i % 2) * 5} rx={4.4} ry={18} fill={tint('#4b7f4e')} />)}
      </>
    )}
    {id === 'view-city' && (
      <>
        {range(17).map((i) => { const h = 50 + rnd(i + 2) * 62; return <rect key={i} x={i * 25 - 6} y={222 - h} width={22} height={h} fill={tint('#a9bdd0')} />; })}
        {range(12).map((i) => {
          const h = 40 + rnd(i + 21) * 78;
          const x = i * 35 - 8;
          return (
            <g key={i}>
              <rect x={x} y={226 - h} width={29} height={h} fill={tint(['#6f86a3', '#8795ab', '#5f7793'][i % 3])} />
              {range(Math.floor(h / 11) * 3).map((k) => <rect key={k} x={x + 4 + (k % 3) * 8} y={232 - h + Math.floor(k / 3) * 11} width={5} height={6} fill={night ? (rnd(i * 40 + k) > 0.42 ? '#ffe28a' : '#33435c') : tint('#cfe4f0')} />)}
            </g>
          );
        })}
        <path d="M 299 118 V 92" stroke={tint('#5f7793')} strokeWidth={2.4} /><circle cx={299} cy={91} r={2.4} fill="#f2574a" />
        <path d="M 0 220 Q 120 204 230 218 Q 320 206 400 218 V 300 H 0 Z" fill={near} />
        {range(14).map((i) => <circle key={i} cx={i * 30 + rnd(i) * 10} cy={216} r={8 + rnd(i + 3) * 4} fill={tint('#5c9a58')} />)}
      </>
    )}
    {id === 'view-fuji' && (
      <>
        <path d="M 40 216 Q 130 184 180 108 Q 200 100 220 108 Q 270 184 360 216 Z" fill={tint('#7f95c0')} />
        <path d="M 180 108 Q 200 100 220 108 Q 231 126 246 145 L 232 139 L 222 151 L 211 138 L 200 153 L 188 138 L 177 151 L 168 139 L 154 145 Q 169 126 180 108 Z" fill={tint('#ffffff')} />
        <path d="M 0 208 Q 110 186 210 206 Q 310 190 400 206 V 300 H 0 Z" fill={near} />
        <g fill={tint('#d6432f')} stroke={tint('#7d2a22')} strokeWidth={1}><path d="M 292 176 V 218 h 5 V 176 Z M 323 176 V 218 h 5 V 176 Z M 288 184 H 332 v 4 H 288 Z" /><path d="M 282 170 Q 310 176 338 170 L 336 178 H 284 Z" /></g>
        {[[34, 1], [372, 0.85]].map(([x, k]) => (
          <g key={x} transform={`translate(${x} 232) scale(${k})`}>
            <path d="M -4 6 Q 1 -26 -8 -50 M 0 -26 Q 10 -40 20 -50 M -3 -30 Q -16 -44 -24 -48" stroke={tint('#6a4636')} strokeWidth={6} strokeLinecap="round" fill="none" />
            {[[-26, -54, 19], [2, -68, 24], [24, -56, 18], [-10, -46, 16], [12, -46, 15]].map(([cx, cy, r], i) => <circle key={i} cx={cx} cy={cy} r={r} fill={tint(i % 2 ? '#f7a9c4' : '#fbc3d6')} />)}
            {range(26).map((i) => <circle key={i} cx={-38 + rnd(i) * 76} cy={-84 + rnd(i + 11) * 48} r={2} fill={tint('#fff0f5')} />)}
          </g>
        ))}
      </>
    )}
  </g>
);
