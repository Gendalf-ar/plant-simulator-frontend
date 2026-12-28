import { serratedLeaf } from '../Art/artUtils';

const GOLD = '#f7c843';
const GOLD_LINE = '#8a5a10';

const Bee = ({ x, y, delay }: { x: number; y: number; delay: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <g className="art-breeze" style={{ animationDelay: `${delay}s` }}>
      <ellipse cx={-1} cy={-3} rx={2.2} ry={3} fill="#eaf6ff" stroke="#7d93a3" strokeWidth={0.6} opacity={0.9} />
      <ellipse rx={4} ry={2.8} fill="#ffcf3f" stroke="#4b3426" strokeWidth={0.9} /><path d="M -0.8 -2.7 V 2.7 M 1.6 -2.4 V 2.4" stroke="#4b3426" strokeWidth={1.1} />
    </g>
  </g>
);

/** Фигурки за события недели. Рисуются так же, как остальные: 0,0 – середина основания */
export const EventFigure = ({ id }: { id: string }) => (
  <>
    {id === 'figure-basket' && (
      <g stroke="#6d4525" strokeWidth={1.2}>
        <path d="M -17 -17 Q -16 -50 0 -50 Q 16 -50 17 -17" fill="none" strokeWidth={4.4} /><path d="M -17 -17 Q -16 -50 0 -50 Q 16 -50 17 -17" fill="none" stroke="#d9a05a" strokeWidth={2} />
        <path d="M 6 -18 Q 10 -34 18 -31 Q 21 -24 15 -16 Z" fill="#5da843" stroke="#2f6a2a" /><path d="M 10 -20 Q 13 -28 17 -28" fill="none" stroke="#cdeb9f" strokeWidth={1.4} />
        <path d="M -20 -18 Q -20 -32 -11 -31 Q -5 -28 -7 -17 Z" fill="#f0a52e" stroke="#a9691a" /><path d="M -13 -31 q -1 -4 2 -6" fill="none" stroke="#3f7f35" strokeWidth={2.2} />
        <circle cx={1} cy={-24} r={9} fill="#e0402f" stroke="#7d2a22" /><path d="M -3 -29 q 3 -3 6 -1" fill="none" stroke="#fff" strokeWidth={1.8} opacity={0.6} /><path d="M 1 -32 l -5 2 M 1 -32 l 5 2 M 1 -32 v 4 M 1 -32 v -3" stroke="#3f7f35" strokeWidth={2} />
        <path d="M -20 -19 H 20 L 15 0 H -15 Z" fill="#d9a05a" /><path d="M -18.6 -13 H 18.6 M -17 -7 H 17 M -12 -19 L -9 0 M -4 -19 L -3 0 M 4 -19 L 3 0 M 12 -19 L 9 0" strokeWidth={0.9} opacity={0.6} /><path d="M -21 -19 H 21" stroke="#8d5e34" strokeWidth={4.4} />
      </g>
    )}
    {id === 'figure-tomato' && (
      <g stroke="#7d2a22" strokeWidth={1.3}>
        <path d="M -6 -1 C -23 0 -25 -34 -8 -35 Q 0 -33 8 -35 C 25 -34 23 0 6 -1 Q 0 1 -6 -1 Z" fill="#e23c2c" /><path d="M -15 -24 Q -14 -30 -8 -31" fill="none" stroke="#fff" strokeWidth={3} opacity={0.55} />
        <path d="M 0 -34 Q -8 -36 -13 -29 Q -6 -30 -3 -27 Q -1 -30 0 -24 Q 1 -30 3 -27 Q 6 -30 13 -29 Q 8 -36 0 -34 Z" fill="#5aa845" stroke="#2f6a2a" />
        <path d="M -10 -36 L -12 -52 L -5 -45 L 0 -55 L 5 -45 L 12 -52 L 10 -36 Q 0 -33 -10 -36 Z" fill={GOLD} stroke={GOLD_LINE} />
        <g fill="#fff3b8" stroke={GOLD_LINE} strokeWidth={0.8}><circle cx={-12} cy={-52.6} r={1.9} /><circle cy={-55.6} r={1.9} /><circle cx={12} cy={-52.6} r={1.9} /></g><circle cy={-40} r={2.2} fill="#5bb0e6" stroke={GOLD_LINE} strokeWidth={0.8} />
        <ellipse cx={-6} cy={-16} rx={1.7} ry={2.3} fill="#2c1512" stroke="none" /><ellipse cx={6} cy={-16} rx={1.7} ry={2.3} fill="#2c1512" stroke="none" /><path d="M -4 -10.6 Q 0 -7 4 -10.6" fill="none" stroke="#2c1512" strokeWidth={1.5} />
        <circle cx={-11} cy={-11.6} r={2.4} fill="#ff8f7c" stroke="none" opacity={0.8} /><circle cx={11} cy={-11.6} r={2.4} fill="#ff8f7c" stroke="none" opacity={0.8} />
      </g>
    )}
    {id === 'figure-leaf' && (
      <g stroke={GOLD_LINE} strokeWidth={1.1}>
        <path d="M -15 0 L -12 -10 H 12 L 15 0 Z" fill="#4c5a6e" stroke="#1e2733" /><rect x={-7} y={-7.6} width={14} height={5} rx={1} fill="#ffe08a" strokeWidth={0.8} /><path d="M 0 -10 V -24" strokeWidth={4.4} /><path d="M 0 -10 V -24" stroke={GOLD} strokeWidth={2.4} />
        {[[-168, 13], [-12, 13], [-148, 23], [-32, 23], [-120, 31], [-60, 31], [-90, 36]].map(([angle, length]) => (
          <g key={angle} transform={`translate(0 -24) rotate(${angle})`}><path d={serratedLeaf(length, length * 0.17, 5)} fill={GOLD} /><path d={`M 2 0 H ${length * 0.84}`} stroke="#fff3b8" strokeWidth={1} /></g>
        ))}
      </g>
    )}
    {id === 'figure-rosin' && (
      <g stroke="#6d7a86" strokeWidth={1.2}>
        <path d="M -16 0 L -13 -8 H 13 L 16 0 Z" fill="#7b5238" stroke="#4b2f1d" />
        <path d="M -14 -9 Q -17 -11 -16 -16 V -34 Q -16 -39 -11 -40 H 11 Q 16 -39 16 -34 V -16 Q 17 -11 14 -9 Z" fill="#e9f5fb" fillOpacity={0.75} />
        <path d="M -13.4 -11 Q -14.6 -20 -13 -24 Q -7 -27 -2 -23 Q 5 -20 13 -25 Q 14.6 -18 13.4 -11 Z" fill="#f2ad2b" stroke={GOLD_LINE} /><path d="M -9 -20 Q -6 -22 -3 -20" fill="none" stroke="#fff3c4" strokeWidth={1.8} />
        <path d="M 0 -58 Q 8 -47 6 -41 H -6 Q -8 -47 0 -58 Z" fill="none" stroke="none" /><rect x={-13} y={-46} width={26} height={7} rx={2} fill="#3d4a5c" stroke="#1e2733" /><path d="M -8 -45 V -40 M -3 -45 V -40 M 3 -45 V -40 M 8 -45 V -40" stroke="#6b7a90" strokeWidth={1} />
        <path d="M 0 -64 Q 7 -55 5.6 -51 Q 4 -47.4 0 -47.4 Q -4 -47.4 -5.6 -51 Q -7 -55 0 -64 Z" fill={GOLD} stroke={GOLD_LINE} /><path d="M -2.6 -53 Q -2.6 -56 -0.6 -58.6" fill="none" stroke="#fff6cf" strokeWidth={1.7} />
        <path d="M -11.6 -34 V -28" stroke="#fff" strokeWidth={2.6} opacity={0.9} /><path className="art-breeze" d="M 13 -57 v 7 M 9.5 -53.5 h 7 M -14 -60 v 5 M -16.5 -57.5 h 5" stroke="#ffd95e" strokeWidth={1.5} />
      </g>
    )}
    {id === 'figure-barrel' && (
      <g stroke="#5f3d1e" strokeWidth={1.2}>
        <path d="M -9 -33 Q -14 -47 -8 -50 Q -2 -49 -3 -33 Z" fill="#5da843" stroke="#2f6a2a" /><path d="M 0 -32 Q -1 -52 5 -53 Q 11 -51 8 -32 Z" fill="#6fba4d" stroke="#2f6a2a" /><path d="M 7 -32 Q 12 -44 17 -41 Q 19 -37 13 -31 Z" fill="#5da843" stroke="#2f6a2a" />
        <path d="M -8 -45 v 0.1 M -6 -39 v 0.1 M 4 -48 v 0.1 M 5 -42 v 0.1 M 3 -37 v 0.1 M 13 -37 v 0.1" stroke="#d3f0ab" strokeWidth={2} />
        <path d="M -15 -33 H 15 Q 21 -17 15 0 H -15 Q -21 -17 -15 -33 Z" fill="#c08546" /><path d="M -8 -33 Q -11 -17 -8 0 M 0 -33 V 0 M 8 -33 Q 11 -17 8 0" fill="none" strokeWidth={0.9} opacity={0.6} />
        <path d="M -17 -26 Q 0 -23 17 -26 M -17 -7 Q 0 -4 17 -7" fill="none" stroke="#5c6877" strokeWidth={3.6} /><ellipse cy={-33} rx={15} ry={3.4} fill="#9fd08a" /><path d="M -15 -20 Q -14 -24 -13 -14" fill="none" stroke="#fff" strokeWidth={1.8} opacity={0.35} />
        <path d="M -12 -34 l -5 -12 m 0 0 l -4 -1 m 4 1 l 1 -5 m -1 5 l -4 -5" fill="none" stroke="#e5c84a" strokeWidth={1.7} />
      </g>
    )}
    {id === 'figure-hive' && (
      <g stroke="#8a5a10" strokeWidth={1.2}>
        <path d="M -14 0 V -7 M 14 0 V -7" stroke="#6d4525" strokeWidth={4} /><rect x={-19} y={-10} width={38} height={5} rx={1.4} fill="#a8733f" stroke="#6d4525" />
        <path d="M -16 -10 Q -20 -16 -15.6 -20 H 15.6 Q 20 -16 16 -10 Z" fill="#f2b93e" /><path d="M -15 -20 Q -18 -26 -13.6 -30 H 13.6 Q 18 -26 15 -20 Z" fill="#f6c552" /><path d="M -13 -30 Q -15 -36 -10.6 -39 H 10.6 Q 15 -36 13 -30 Z" fill="#f2b93e" /><path d="M -10 -39 Q -10 -48 0 -49 Q 10 -48 10 -39 Z" fill="#f6c552" />
        <path d="M -5 -10 V -14 Q -5 -18.6 0 -18.6 Q 5 -18.6 5 -14 V -10 Z" fill="#4b2f1d" /><path d="M -12 -25 h 5 M -10.6 -35 h 4 M -5.6 -44 h 3" stroke="#fff3c4" strokeWidth={2} opacity={0.8} />
        <Bee x={17} y={-42} delay={0} /><Bee x={-19} y={-34} delay={-0.8} /><Bee x={9} y={-56} delay={-1.5} />
      </g>
    )}
    {id === 'figure-cactus' && (
      <g stroke="#23613a" strokeWidth={1.3}>
        <path d="M -12 0 L -14 -12 H 14 L 12 0 Z" fill="#cf6f43" stroke="#7d3b1d" /><path d="M -15.6 -12 H 15.6" stroke="#7d3b1d" strokeWidth={5.4} /><path d="M -14.6 -12 H 14.6" stroke="#e58a5b" strokeWidth={3} />
        <path d="M -8 -24 H -14 Q -18 -24 -18 -29 V -35" fill="none" strokeWidth={8} /><path d="M -8 -24 H -14 Q -18 -24 -18 -29 V -35" fill="none" stroke="#58ad62" strokeWidth={5.4} /><path d="M 8 -20 H 14 Q 18 -20 18 -25 V -30" fill="none" strokeWidth={8} /><path d="M 8 -20 H 14 Q 18 -20 18 -25 V -30" fill="none" stroke="#58ad62" strokeWidth={5.4} />
        <path d="M -9.6 -13 V -40 Q -9.6 -50 0 -50 Q 9.6 -50 9.6 -40 V -13 Z" fill="#58ad62" /><path d="M -5 -14 V -18 M 0 -14 V -19 M 5 -14 V -18 M -6.6 -42 V -44 M 6.6 -42 V -44" stroke="#a9e0a0" strokeWidth={1.4} />
        <circle cx={-3.8} cy={-35} r={1.5} fill="#1d2a1d" stroke="none" /><circle cx={3.8} cy={-35} r={1.5} fill="#1d2a1d" stroke="none" /><path d="M -7 -28.4 Q -4 -32 0 -30 Q 4 -32 7 -28.4 Q 3 -27 0 -28.6 Q -3 -27 -7 -28.4 Z" fill="#4b3426" stroke="none" />
        <g stroke="#96631c"><ellipse cy={-45} rx={21} ry={5} fill="#f0c25a" /><path d="M -8.4 -46 Q -8 -61 0 -61 Q 8 -61 8.4 -46 Q 0 -43 -8.4 -46 Z" fill="#f6d06f" /><path d="M -8.6 -49 Q 0 -45.4 8.6 -49" fill="none" stroke="#d4453a" strokeWidth={2.8} /></g>
        <g fill="#d4453a" stroke="none"><circle cx={-16} cy={-44} r={1.1} /><circle cx={16} cy={-44} r={1.1} /><circle cx={-9} cy={-41.6} r={1.1} /><circle cx={9} cy={-41.6} r={1.1} /></g>
      </g>
    )}
    {id === 'figure-samovar' && (
      <g stroke={GOLD_LINE} strokeWidth={1.2} strokeLinejoin="round">
        <path d="M -12 0 L -9 -5 H 9 L 12 0 Z" fill="#e0a92e" /><rect x={-6} y={-11} width={12} height={6} fill="#c98f22" />
        <path d="M -13 -28 Q -22 -34 -20 -25 Q -19 -20 -13 -21 M 13 -28 Q 22 -34 20 -25 Q 19 -20 13 -21" fill="none" strokeWidth={4} /><path d="M -13 -28 Q -22 -34 -20 -25 Q -19 -20 -13 -21 M 13 -28 Q 22 -34 20 -25 Q 19 -20 13 -21" fill="none" stroke={GOLD} strokeWidth={1.8} />
        <path d="M -13 -36 Q -16 -20 -6 -11 H 6 Q 16 -20 13 -36 Z" fill={GOLD} /><path d="M -9.6 -33 Q -11 -22 -5 -15" fill="none" stroke="#fff6cf" strokeWidth={2.4} opacity={0.85} />
        <path d="M -14.6 -36 H 14.6 L 11 -40 H -11 Z" fill="#e0a92e" /><path d="M -9 -40 Q -7 -46 -4 -46 H 4 Q 7 -46 9 -40 Z" fill={GOLD} />
        <path d="M -2 -18 H 2 V -13 H 4 V -9 H 0 V -13 H -2 Z" fill="#b87a18" /><path d="M -3.4 -20 H 3.4 M 0 -20 V -17" strokeWidth={2} />
        <path d="M -5 -47 H 5 Q 10 -48 9 -54 Q 6 -59 0 -59 Q -8 -59 -8.4 -52 Q -8 -48 -5 -47 Z" fill="#fff8ee" stroke="#9a5a4a" /><path d="M 8.6 -54 Q 13 -57 14 -52 M -8 -54 q -5 0 -4 4 q 1 3 5 1.6" fill="none" stroke="#9a5a4a" strokeWidth={1.6} /><path d="M -5 -60 Q 0 -63 5 -60 Z" fill="#fff8ee" stroke="#9a5a4a" />
        <g fill="#d9473d" stroke="none"><circle cx={-3.4} cy={-53} r={1.8} /><circle cx={1.4} cy={-54.6} r={1.8} /><circle cx={4.4} cy={-51.6} r={1.6} /></g>
        <path className="art-breeze" d="M 17 -58 q 3 -4 0 -7 q -3 -3 0 -6" fill="none" stroke="#fff" strokeWidth={1.8} strokeLinecap="round" opacity={0.75} />
      </g>
    )}
    {id === 'figure-strawberry' && (
      <g stroke="#8c1f27" strokeWidth={1.3} strokeLinejoin="round">
        <ellipse cy={-1} rx={23} ry={3.6} fill="#7cbf57" stroke="#3f7f35" />
        <path d="M -20 -37 C -23 -18 -14 -2 -7 -1 H 7 C 14 -2 23 -18 20 -37 Q 0 -44 -20 -37 Z" fill="#e8323f" /><path d="M -16 -33 Q -17 -21 -12 -13" fill="none" stroke="#fff" strokeWidth={2.8} opacity={0.5} />
        <path d="M -9 -31 v 2 M 0 -33 v 2 M 9 -31 v 2 M -14 -23 v 2 M 15 -24 v 2 M 14 -14 v 2 M -11 -8 v 2" stroke="#ffe08a" strokeWidth={1.9} strokeLinecap="round" />
        <path d="M -6 -1 V -13 Q -6 -20 0 -20 Q 6 -20 6 -13 V -1 Z" fill="#a8693a" stroke="#4b2f1d" /><path d="M -2 -18.6 V -1 M 2 -18.6 V -1" stroke="#4b2f1d" strokeWidth={0.7} opacity={0.6} /><circle cx={3.8} cy={-9} r={1.1} fill={GOLD} stroke="none" />
        <circle cx={11.5} cy={-20} r={4} fill="#ffe9a0" stroke="#fff" strokeWidth={1.8} /><path d="M 11.5 -24 V -16 M 7.5 -20 H 15.5" stroke="#fff" strokeWidth={1.1} />
        <path d="M 0 -52 Q -7 -52 -9 -46 Q -20 -50 -27 -38 Q -19 -40 -16 -33 Q -11 -40 -7 -35 Q -3 -41 0 -33 Q 3 -41 7 -35 Q 11 -40 16 -33 Q 19 -40 27 -38 Q 20 -50 9 -46 Q 7 -52 0 -52 Z" fill="#5aa845" stroke="#2f6a2a" /><path d="M 0 -51 Q -1 -58 5 -61" fill="none" stroke="#2f6a2a" strokeWidth={3.6} strokeLinecap="round" />
        <path d="M -19 -2 V -9 M 19 -2 V -7" stroke="#3f7f35" strokeWidth={1.6} /><g fill="#fff" stroke="#c9a7a0" strokeWidth={0.6}><circle cx={-19} cy={-10} r={2.8} /><circle cx={19} cy={-8} r={2.8} /></g><circle cx={-19} cy={-10} r={1.1} fill={GOLD} stroke="none" /><circle cx={19} cy={-8} r={1.1} fill={GOLD} stroke="none" />
      </g>
    )}
    {id === 'figure-herbs' && (
      <g stroke="#2e6a72" strokeWidth={1.3} strokeLinejoin="round">
        <g stroke="#2f6a2a"><path d="M -6 -24 Q -10 -38 -9 -46 M 1 -24 Q 1 -42 2 -52 M 7 -24 Q 11 -36 12 -43" fill="none" strokeWidth={2} />
          {[[-9, -46, -100], [-9, -39, -165], [-8, -38, -20], [2, -52, -88], [1.6, -45, -170], [1.6, -44, -12], [1.2, -36, -160], [1.2, -35, -22], [12, -43, -75], [10, -36, -10], [9, -34, -165]].map(([x, y, angle], i) => (
            <g key={i} transform={`translate(${x} ${y}) rotate(${angle})`}><path d="M 0 0 Q 5 -5.4 12 0 Q 5 5.4 0 0 Z" fill={i % 3 ? '#62b14a' : '#8fd06a'} strokeWidth={1} /><path d="M 1.6 0 H 9" stroke="#d3f0ab" strokeWidth={0.8} /></g>
          ))}
        </g>
        <path d="M 12 -21 Q 27 -26 25 -13 Q 23 -4 12 -5" fill="none" strokeWidth={4.6} /><path d="M 12 -21 Q 27 -26 25 -13 Q 23 -4 12 -5" fill="none" stroke="#7fd0d6" strokeWidth={2.2} />
        <path d="M -12 -7 L -25 -25 L -21 -27 L -11 -17 Z" fill="#58b5bd" /><path d="M -29 -24 L -20 -31 L -18.6 -28 L -26.6 -21.6 Z" fill="#7fd0d6" />
        <path d="M -13 -25 H 13 L 15 0 H -15 Z" fill="#6cc4cb" /><ellipse cy={-25} rx={13} ry={3} fill="#4b3426" /><path d="M -10 -20 L -11 -4" stroke="#fff" strokeWidth={2.4} opacity={0.55} strokeLinecap="round" />
        <path d="M -14.4 -7 H 14.4" stroke="#fff" strokeWidth={1.8} opacity={0.7} /><path d="M 0 -10.4 C -6 -14 -4 -19 0 -16 C 4 -19 6 -14 0 -10.4 Z" fill="#fff3b8" stroke="none" />
      </g>
    )}
  </>
);
