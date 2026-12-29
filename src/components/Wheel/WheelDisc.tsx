import { animate, useMotionValue, useMotionValueEvent, useReducedMotion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import type { WheelSector } from '../../api/wheelApi';
import { ICONS } from '../../config/icons';
import { describeSector, getSectorAt, getStopAngle } from '../../data/wheel';
import { playTick } from '../../utils/wheelTick';
import { OUTLINE } from '../Art/artUtils';

const R = 130;
const SPIN_SECONDS = 4.6;
const TURNS = 5;

const LOOKS: Record<string, { fill: string; text: string }> = {
  main: { fill: '#e2453c', text: '#ffffff' },
  'coins-xl': { fill: '#f6c02c', text: '#3b2a05' },
  token: { fill: '#8f5cc9', text: '#ffffff' },
  tokens: { fill: '#6b3fa3', text: '#ffffff' },
  supplies: { fill: '#3f9a4b', text: '#ffffff' },
};
const PLAIN = { fill: '#fff4d6', text: '#3b2a05' };

const toPoint = (degrees: number, radius: number) => {
  const angle = ((degrees - 90) * Math.PI) / 180;
  return `${(Math.cos(angle) * radius).toFixed(2)} ${(Math.sin(angle) * radius).toFixed(2)}`;
};

interface WheelDiscProps {
  sectors: WheelSector[];
  /** Что под стрелкой до первого вращения */
  start: number;
  /** Номер вращения и сектор, на котором оно закончится. null – колесо стоит */
  target: { key: number; index: number } | null;
  onStop: () => void;
  /** Игрок не хочет ждать */
  isSkipped: boolean;
}

/** Само колесо: крутится, замедляется и щёлкает стрелкой о колышки */
export const WheelDisc = ({ sectors, start, target, onStop, isSkipped }: WheelDiscProps) => {
  const still = useReducedMotion() ?? false;
  const angle = useMotionValue((-start * 360) / sectors.length);
  const pointer = useMotionValue(0);
  const disc = useRef<SVGGElement>(null);
  const arrow = useRef<SVGGElement>(null);
  // Поворот пишем прямо в рисунок: так центр вращения не зависит от размеров того, что внутри
  useMotionValueEvent(angle, 'change', (value) => disc.current?.setAttribute('transform', `rotate(${value})`));
  useMotionValueEvent(pointer, 'change', (value) => arrow.current?.setAttribute('transform', `rotate(${value} 0 ${-R - 18})`));
  const running = useRef<ReturnType<typeof animate> | null>(null);
  const finish = useRef(onStop);
  useEffect(() => { finish.current = onStop; });

  const count = sectors.length;
  const key = target?.key;
  const index = target?.index;
  useEffect(() => {
    if (key === undefined || index === undefined) return;
    let current = getSectorAt(angle.get(), count);
    const stopAt = getStopAngle(angle.get(), index, count, TURNS, Math.random() * 0.7 - 0.35);
    const controls = animate(angle, stopAt, {
      duration: still ? 0 : SPIN_SECONDS,
      ease: [0.16, 0.62, 0.12, 1],
      onUpdate: (value) => {
        const next = getSectorAt(value, count);
        if (next === current) return;
        current = next;
        playTick();
        pointer.set(-16);
        animate(pointer, 0, { type: 'spring', stiffness: 500, damping: 16 });
      },
      onComplete: () => finish.current(),
    });
    running.current = controls;
    return () => controls.stop();
  }, [key, index, count, still, angle, pointer]);

  useEffect(() => {
    if (isSkipped) running.current?.complete();
  }, [isSkipped]);

  const [initialTurn] = useState(() => `rotate(${(-start * 360) / count})`);
  const step = 360 / count;
  return (
    <svg viewBox="-152 -164 304 326" className="mx-auto block w-full max-w-[340px]" role="img" aria-label="Колесо удачи">
      <circle r={R + 14} fill="#b9793c" stroke={OUTLINE} strokeWidth={3} />
      <circle r={R + 8} fill="none" stroke="#e0a868" strokeWidth={3} />
      <g ref={disc} transform={initialTurn}>
        {sectors.map((sector, i) => {
          const { fill, text } = LOOKS[sector.id] ?? PLAIN;
          const { icon, short } = describeSector(sector);
          const middle = i * step;
          return (
            <g key={sector.id}>
              <path d={`M 0 0 L ${toPoint(middle - step / 2, R)} A ${R} ${R} 0 0 1 ${toPoint(middle + step / 2, R)} Z`} fill={fill} stroke={OUTLINE} strokeWidth={2} strokeLinejoin="round" />
              <g transform={`rotate(${middle})`}>
                {sector.main && <circle cy={-R + 30} r={20} fill="#fff" />}
                <image href={ICONS[icon]} x={-16} y={-R + 14} width={32} height={32} />
                <text y={-R + 65} textAnchor="middle" fontSize={short.length > 5 ? 13 : 18} fontWeight={800} fill={text}>{short}</text>
              </g>
            </g>
          );
        })}
        {sectors.map((sector, i) => <circle key={sector.id} r={4.5} fill="#fff" stroke={OUTLINE} strokeWidth={1.5} transform={`rotate(${(i + 0.5) * step}) translate(0 ${-R + 2})`} />)}
      </g>
      <circle r={25} fill="#f6c02c" stroke={OUTLINE} strokeWidth={3} />
      <circle r={16} fill="#fff4d6" stroke="#b9793c" strokeWidth={2} />
      <path d="M 0 9 V -2 M 0 2 Q -10 2 -10 -8 Q 0 -8 0 2 M 0 -1 Q 0 -11 10 -11 Q 10 -1 0 -1" fill="#4caf50" stroke={OUTLINE} strokeWidth={1.6} strokeLinejoin="round" strokeLinecap="round" />
      <g ref={arrow}>
        <path d={`M -15 ${-R - 30} Q 0 ${-R - 36} 15 ${-R - 30} L 0 ${-R + 12} Z`} fill="#e2453c" stroke={OUTLINE} strokeWidth={3} strokeLinejoin="round" />
        <circle cy={-R - 18} r={5} fill="#fff" stroke={OUTLINE} strokeWidth={2} />
      </g>
    </svg>
  );
};
