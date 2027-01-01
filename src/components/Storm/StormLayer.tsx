import type { ShelterId, StormKind } from '../../utils/storm';

export interface StormScene { kind: StormKind; isOn: boolean; done: ShelterId[] }
interface Spot { x: number; floor: number; scale: number; isSeed: boolean }

/** Порывы ветра и перекати-листья */
const Gusts = ({ height }: { height: number }) => (
  <g className="storm-gust" fill="none" stroke="#fff" strokeWidth={2.4} strokeLinecap="round" opacity={0.75} pointerEvents="none">
    {[0.16, 0.3, 0.45, 0.6, 0.76].map((k, i) => <path key={k} d={`M ${-80 + i * 74} ${height * k} q 40 -12 76 0 t 62 -5 q 16 -12 5 -18 q -12 -3 -12 8`} />)}
    {[0.22, 0.52, 0.7].map((k, i) => <path key={k} d={`M ${40 + i * 120} ${height * k} q 8 -8 15 0 q -7 8 -15 0 Z`} fill="#a9b54c" stroke="#6d7a2c" strokeWidth={1} />)}
  </g>
);

/** Позади растений: колышки и солома у стеблей */
export const ShelterBack = ({ scene, spots }: { scene: StormScene; spots: Spot[] }) => (
  <g pointerEvents="none">
    {scene.done.includes('stakes') && spots.filter((s) => !s.isSeed).map(({ x, floor, scale }, i) => (
      <g key={i} transform={`translate(${x} ${floor}) scale(${scale})`}>
        <path d="M -15 -30 V -142 M 15 -30 V -142" stroke="#7f5228" strokeWidth={5} strokeLinecap="round" />
        <path d="M -15 -30 V -142 M 15 -30 V -142" stroke="#d3a063" strokeWidth={2.8} strokeLinecap="round" />
      </g>
    ))}
  </g>
);

/** Перед растениями: верёвки, солома, полотно, сетка и навес */
export const ShelterFront = ({ scene, spots, left, right, top, height, uid }: {
  scene: StormScene; spots: Spot[]; left: number; right: number; top: number; height: number; uid: string;
}) => {
  const has = (id: ShelterId) => scene.done.includes(id);
  const width = right - left;
  return (
    <g pointerEvents="none">
      {has('stakes') && spots.filter((s) => !s.isSeed).map(({ x, floor, scale }, i) => (
        <path key={i} transform={`translate(${x} ${floor}) scale(${scale})`} d="M -16 -84 Q 0 -76 16 -84 M -16 -116 Q 0 -108 16 -116" fill="none" stroke="#f2e2b8" strokeWidth={2.6} strokeLinecap="round" />
      ))}
      {has('mulch') && spots.map(({ x, floor, scale }, i) => (
        <g key={i} transform={`translate(${x} ${floor}) scale(${scale})`} strokeLinecap="round" fill="none">
          {[-20, -13, -6, 1, 8, 15, 21].map((dx, n) => <path key={dx} d={`M ${dx - 6} ${-41 + (n % 3) * 2} l ${11 + (n % 2) * 3} ${n % 2 ? -5 : 4}`} stroke={n % 2 ? '#e7c668' : '#c99d3c'} strokeWidth={3} />)}
        </g>
      ))}
      {has('cover') && spots.map(({ x, floor, scale, isSeed }, i) => (
        <g key={i} transform={`translate(${x} ${floor}) scale(${scale})`} strokeLinejoin="round">
          <path d={isSeed ? 'M -33 -2 Q -32 -62 0 -66 Q 32 -62 33 -2 Q 16 5 0 0 Q -16 5 -33 -2 Z' : 'M -42 -2 Q -46 -150 0 -158 Q 46 -150 42 -2 Q 20 6 0 0 Q -20 6 -42 -2 Z'} fill="#fff" fillOpacity={0.72} stroke="#b9c9d6" strokeWidth={1.8} />
          <path d={isSeed ? 'M -12 -6 Q -14 -44 -2 -60 M 14 -6 Q 15 -40 6 -58' : 'M -18 -6 Q -22 -116 -4 -150 M 20 -6 Q 23 -104 8 -148'} fill="none" stroke="#c9d6e0" strokeWidth={1.8} />
        </g>
      ))}
      {has('net') && (
        <g>
          <defs><pattern id={`${uid}net`} width={7} height={7} patternUnits="userSpaceOnUse"><path d="M 0 0 L 7 7 M 7 0 L 0 7" stroke="#2f6b46" strokeWidth={1.3} /></pattern></defs>
          <path d={`M ${left - 6} ${top} H ${right + 6} L ${right - 4} ${top + 22} Q ${left + width * 0.75} ${top + 30} ${left + width / 2} ${top + 23} T ${left + 4} ${top + 22} Z`} fill={`url(#${uid}net)`} stroke="#2f6b46" strokeWidth={2} />
        </g>
      )}
      {has('canopy') && (
        <g strokeLinejoin="round">
          <path d={`M ${left - 14} ${top + 16} L 200 ${top - 16} L ${right + 14} ${top + 16} L ${right + 10} ${top + 27} L 200 ${top - 3} L ${left - 10} ${top + 27} Z`} fill="#5f9fd0" stroke="#2f5f8a" strokeWidth={2} />
          <path d={`M ${left - 6} ${top + 15} L 200 ${top - 11} L ${right + 6} ${top + 15}`} fill="none" stroke="#b5dcf5" strokeWidth={2.4} />
        </g>
      )}
      {scene.isOn && scene.kind === 'wind' && <Gusts height={height} />}
      {scene.isOn && scene.kind === 'frost' && <rect width={400} height={height} fill="#cfe8ff" opacity={0.2} />}
      {scene.isOn && scene.kind === 'heat' && <rect width={400} height={height} fill="#ffb64d" opacity={0.14} />}
    </g>
  );
};
