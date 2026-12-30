import type { ReactNode } from 'react';
import { BENCH_HEIGHT } from '../../utils/gearLayout';
import type { BenchCell, BenchItem } from '../../utils/gearLayout';

const DARK = { frame: '#434d66', edge: '#232a3b', shine: '#7683a3', inside: '#c9d0de', floor: '#8d97ad', door: '#515c78', knob: '#aab4c9' };
const WOOD = { frame: '#c98f58', edge: '#7f5228', shine: '#f0c896', inside: '#f4e6cc', floor: '#c9a579', door: '#d9a873', knob: '#7f5228' };

interface GearBenchProps {
  left: number;
  right: number;
  top: number;
  cells: BenchCell[];
  isWooden: boolean;
  /** Приборы по местам. Пустое место закрыто дверцей */
  items: Partial<Record<BenchItem, ReactNode>>;
}

/** Тумба под садом: бак, увлажнитель, обогреватель, кондиционер и источник CO₂ стоят в ней по местам */
export const GearBench = ({ left, right, top, cells, isWooden, items }: GearBenchProps) => {
  const color = isWooden ? WOOD : DARK;
  const bottom = top + BENCH_HEIGHT;
  return (
    <g>
      <ellipse cx={(left + right) / 2} cy={bottom + 2} rx={(right - left) / 2 + 6} ry={4.5} fill="#3b2410" opacity={0.28} />
      <rect x={left} y={top} width={right - left} height={BENCH_HEIGHT} rx={6} fill={color.frame} stroke={color.edge} strokeWidth={1.4} />
      <path d={`M ${left + 6} ${top + 2.4} H ${right - 6}`} stroke={color.shine} strokeWidth={1.4} strokeLinecap="round" opacity={0.8} />
      {cells.map(({ item, x, width }) => {
        const content = items[item];
        const box = { x: x + 2, y: top + 5, width: width - 4, height: BENCH_HEIGHT - 10, rx: 3.5 };
        return content ? (
          <g key={item}>
            <rect {...box} fill={color.inside} stroke={color.edge} strokeWidth={1.1} />
            <path d={`M ${box.x + 1} ${bottom - 12} H ${box.x + box.width - 1} V ${bottom - 7.5} Q ${box.x + box.width - 1} ${bottom - 5.6} ${box.x + box.width - 3.5} ${bottom - 5.6} H ${box.x + 3.5} Q ${box.x + 1} ${bottom - 5.6} ${box.x + 1} ${bottom - 7.5} Z`} fill={color.floor} />
            <path d={`M ${box.x + 2} ${box.y + 2.4} H ${box.x + box.width - 2}`} stroke={color.edge} strokeWidth={3} opacity={0.16} />
            {content}
          </g>
        ) : (
          <g key={item}>
            <rect {...box} fill={color.door} stroke={color.edge} strokeWidth={1.1} />
            <path d={`M ${x + width / 2 - 7} ${top + 12} h 14`} stroke={color.knob} strokeWidth={2.2} strokeLinecap="round" />
          </g>
        );
      })}
    </g>
  );
};
