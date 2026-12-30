import { useEffect } from 'react';
import { animate, m as motion, useMotionValue, useReducedMotion, useTransform } from 'framer-motion';
import { formatCoins } from '../../utils/formatCoins';
import { OUTLINE, rnd } from '../Art/artUtils';

/** Число, которое плавно досчитывает до нового значения */
export const CountUp = ({ value, from = value, delay = 0 }: { value: number; from?: number; delay?: number }) => {
  const reduced = useReducedMotion();
  const count = useMotionValue(from);
  const text = useTransform(count, (v) => formatCoins(Math.round(v)));
  useEffect(() => {
    const controls = animate(count, value, { duration: reduced ? 0 : 0.8, delay: reduced ? 0 : delay, ease: 'easeOut' });
    return () => controls.stop();
  }, [count, value, delay, reduced]);
  return <motion.span>{text}</motion.span>;
};

export const Coin = () => (
  <svg viewBox="-12 -12 24 24" className="w-6 h-6" aria-hidden="true">
    <circle r={10} fill="#f6c02c" stroke={OUTLINE} strokeWidth={1.4} />
    <circle r={6.8} fill="none" stroke="#c98d12" strokeWidth={1.4} />
    <path d="M -5 -4 A 7 7 0 0 1 2 -6.6" stroke="#fff" strokeWidth={1.8} strokeLinecap="round" fill="none" opacity={0.8} />
  </svg>
);

/** Монеты летят из середины экрана к счётчику */
export const CoinFlight = ({ target, onDone }: { target: DOMRect; onDone: () => void }) => {
  const coins = 10;
  const x = window.innerWidth / 2 - 12;
  const y = window.innerHeight / 2 - 12;
  return (
    <div className="fixed inset-0 z-50 pointer-events-none" aria-hidden="true">
      {Array.from({ length: coins }, (_, i) => {
        const angle = (i / coins) * Math.PI * 2;
        const spread = 40 + rnd(i) * 45;
        return (
          <motion.div
            key={i}
            className="absolute left-0 top-0"
            initial={{ x, y, scale: 0, opacity: 1 }}
            animate={{
              x: [x, x + Math.cos(angle) * spread, target.left + target.width / 2 - 12],
              y: [y, y + Math.sin(angle) * spread, target.top + target.height / 2 - 12],
              scale: [0, 1.15, 0.6],
              opacity: [1, 1, 0.9],
            }}
            transition={{ duration: 0.85, times: [0, 0.35, 1], delay: i * 0.045, ease: 'easeInOut' }}
            onAnimationComplete={i === coins - 1 ? onDone : undefined}
          >
            <Coin />
          </motion.div>
        );
      })}
    </div>
  );
};
