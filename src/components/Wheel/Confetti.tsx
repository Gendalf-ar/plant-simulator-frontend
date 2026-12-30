import { m as motion, useReducedMotion } from 'framer-motion';

const COLORS = ['#e2453c', '#f6c02c', '#4caf50', '#8f5cc9', '#3aa0d8', '#ff8fb1'];
/** Разброс без случайных чисел: при перерисовке бумажки не перескакивают */
const spread = (i: number, step: number) => ((i * step) % 100) / 100;

/** Праздничные бумажки на весь экран */
export const Confetti = () => {
  if (useReducedMotion()) return null;
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[55] overflow-hidden">
      {Array.from({ length: 60 }, (_, i) => (
        <motion.span
          key={i}
          className="absolute top-0 block h-3 w-2 rounded-sm"
          style={{ left: `${spread(i, 37) * 100}%`, backgroundColor: COLORS[i % COLORS.length] }}
          initial={{ y: -30, rotate: 0 }}
          animate={{ y: '105vh', x: (spread(i, 61) - 0.5) * 160, rotate: 360 + spread(i, 23) * 900 }}
          transition={{ duration: 2.4 + spread(i, 41) * 2, delay: spread(i, 17) * 0.9, ease: 'linear' }}
        />
      ))}
    </div>
  );
};
