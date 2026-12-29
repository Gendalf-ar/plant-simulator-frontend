import { formatCoins } from '../../utils/formatCoins';
import { useEffect, useState } from 'react';
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from 'framer-motion';
import type { HarvestResult } from '../../store/plantStore';
import { getStrainLook } from '../../config/seeds/look';
import { HarvestFruit } from '../Art/PlantFigure';
import { OUTLINE, rnd } from '../Art/artUtils';
import { DiaryChart } from '../Plant/DiaryChart';
import { ReviewButton } from '../Plant/ReviewButton';
import { QualityBreakdown } from '../Plant/QualityBreakdown';
import { Button, Icon } from '../UI';
import { isOrderDone } from '../../data/orders';
import { SEASON_BONUS } from '../../data/seasons';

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

const Coin = () => (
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

// Куда ложатся плоды: задний ряд, потом передний
const PILE = [[-46, 4], [-16, 0], [16, 0], [46, 4], [-32, -14], [0, -18], [32, -14]] as const;

const Basket = ({ result, still }: { result: HarvestResult; still: boolean }) => (
  <svg viewBox="-150 -140 300 230" className="w-full h-52" role="img" aria-label="Корзина с урожаем">
    {result.quality >= 75 && (
      <motion.g
        initial={still ? false : { opacity: 0, scale: 0.4 }}
        animate={{ opacity: 0.55, scale: 1, rotate: still ? 0 : 50 }}
        transition={{ opacity: { delay: 1.1, duration: 0.4 }, scale: { delay: 1.1, duration: 0.5 }, rotate: { duration: 14, ease: 'linear', repeat: Infinity } }}
      >
        {/* Невидимый круг держит центр вращения в 0,0 */}
        <circle r={135} fill="none" />
        {Array.from({ length: 12 }, (_, i) => (
          <path key={i} d="M 0 0 L -13 -132 L 13 -132 Z" fill="#fde08a" transform={`rotate(${i * 30})`} />
        ))}
      </motion.g>
    )}
    <ellipse cy={76} rx={92} ry={9} fill="#000" opacity={0.12} />
    <path d="M -74 12 C -74 -92 74 -92 74 12" fill="none" stroke={OUTLINE} strokeWidth={11} />
    <path d="M -74 12 C -74 -92 74 -92 74 12" fill="none" stroke="#b9793c" strokeWidth={8} />
    <ellipse cy={14} rx={82} ry={17} fill="#6e431d" stroke={OUTLINE} strokeWidth={2} />
    {PILE.map(([x, y], i) => (
      <motion.g
        key={i}
        initial={still ? false : { x: x * 2.4, y: -190, rotate: (rnd(i) - 0.5) * 300 }}
        animate={{ x, y, rotate: (rnd(i + 5) - 0.5) * 50 }}
        transition={{ type: 'spring', stiffness: 130, damping: 13, delay: 0.15 + i * 0.12 }}
      >
        <g transform="scale(1.05)"><HarvestFruit variety={result.variety} color={getStrainLook(result.strainId)?.fruit} form={getStrainLook(result.strainId)?.form} /></g>
      </motion.g>
    ))}
    <path d="M -82 14 C -78 54 -68 74 -58 76 L 58 76 C 68 74 78 54 82 14 C 60 34 -60 34 -82 14 Z" fill="#c98a48" stroke={OUTLINE} strokeWidth={2} strokeLinejoin="round" />
    <path d="M -78 34 Q 0 58 78 34 M -72 53 Q 0 75 72 53" fill="none" stroke="#8d5826" strokeWidth={3} />
    {[-50, -25, 0, 25, 50].map((x) => (
      <path key={x} d={`M ${x * 1.18} 28 L ${x} 76`} stroke="#8d5826" strokeWidth={3} opacity={0.75} />
    ))}
    <path d="M -82 14 C -60 34 60 34 82 14" fill="none" stroke="#e0a868" strokeWidth={6} strokeLinecap="round" />
  </svg>
);

/** Ниже этого качества предлагаем разобрать, что пошло не так */
const REVIEW_BELOW = 85;

/** Экран сбора урожая: плоды падают в корзину, награда считается на глазах */
export const HarvestCelebration = ({ result, onClose }: { result: HarvestResult; onClose: () => void }) => {
  const still = useReducedMotion() ?? false;
  const [closing, setClosing] = useState(false);
  const [showDiary, setShowDiary] = useState(false);
  // Мелочи не показываем: у хорошего урожая ругать нечего
  const worst = result.report.lines.find(({ points }) => points <= -3);
  const stars = result.quality > 90 ? 3 : result.quality >= 70 ? 2 : 1;
  const close = () => {
    if (closing) return;
    setClosing(true);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" role="dialog" aria-modal="true" aria-label="Урожай собран">
      <motion.div
        initial={still ? false : { opacity: 0, scale: 0.85 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ type: 'spring', stiffness: 260, damping: 22 }}
        className="bg-white dark:bg-surface-800 rounded-2xl w-full max-w-sm max-h-full p-5 shadow-2xl text-center overflow-x-hidden overflow-y-auto"
      >
        <h2 className="text-xl font-bold text-surface-800 dark:text-surface-100">Урожай собран!</h2>
        <p className="text-sm text-surface-500 dark:text-surface-400">{result.name}</p>
        {result.wavesLeft > 0 && (
          <p className="mt-1 text-sm font-medium text-primary-700 dark:text-primary-300">
            Куст остался в горшке и даст ещё {result.wavesLeft === 1 ? 'один урожай' : 'два урожая'}
          </p>
        )}

        <Basket result={result} still={still} />

        <div className="flex justify-center gap-1" role="img" aria-label={`Звёзд: ${stars} из 3`}>
          {[0, 1, 2].map((i) => (
            <motion.svg
              key={i}
              viewBox="-12 -12 24 24"
              className="w-8 h-8"
              initial={still ? false : { scale: 0, rotate: -90 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: 'spring', stiffness: 300, damping: 12, delay: 1 + i * 0.15 }}
            >
              <path
                d="M 0 -10 L 3 -3.6 L 10 -3 L 4.8 1.8 L 6.3 8.8 L 0 5.2 L -6.3 8.8 L -4.8 1.8 L -10 -3 L -3 -3.6 Z"
                fill={i < stars ? '#f6c02c' : '#e2e5e0'}
                stroke={i < stars ? OUTLINE : '#b8beb5'}
                strokeWidth={1.2}
                strokeLinejoin="round"
              />
            </motion.svg>
          ))}
        </div>
        <p className="text-sm text-surface-500 dark:text-surface-400 mt-1">Качество {result.quality}%</p>

        <div className="flex justify-center items-center gap-5 mt-3 text-2xl font-bold tabular-nums">
          {!result.kept && <span className="flex items-center gap-1.5 text-amber-700 dark:text-amber-300"><Coin /><span>+<CountUp value={result.coins} from={0} delay={1} /></span></span>}
          <span className="text-primary-700 dark:text-primary-300">+<CountUp value={result.exp} from={0} delay={1} /> опыта</span>
        </div>

        {result.kept && (
          <p className="mt-2 text-sm text-surface-600 dark:text-surface-300">{result.kept.how === 'pantry' ? `Порций в кладовой прибавилось: ${result.kept.grams}. Приготовьте из них что-нибудь на «Кухне»` : <>{result.kept.grams} г {result.kept.how === 'freeze' ? 'убраны в морозилку' : 'повешены сушиться'}. Ищите их в «Мастерской»</>}</p>
        )}
        {result.inSeason && !result.kept && (
          <p className="mt-2 text-sm text-surface-600 dark:text-surface-300">Урожай в сезоне: цена выше на {Math.round((SEASON_BONUS - 1) * 100)}%</p>
        )}
        {result.albumNews && (
          <p className="mt-2 text-sm font-medium text-surface-700 dark:text-surface-200">
            <Icon name="status.album" size="sm" /> {result.albumNews === 'new' ? 'Новый сорт в альбоме!' : 'Рекорд качества для этого сорта!'}
          </p>
        )}
        {result.seeds.length > 0 && (
          <div className="mt-2 text-sm text-surface-700 dark:text-surface-200">
            <p className="font-medium"><Icon name="plant.seed" size="sm" /> Семена в банке семян:</p>
            {result.seeds.map((s) => <p key={s.id}>{s.name}: {s.count} шт.</p>)}
          </div>
        )}
        {result.order && (
          <p className="mt-3 rounded-lg bg-amber-50 dark:bg-surface-700 px-3 py-2 text-sm font-medium text-surface-700 dark:text-surface-200">
            <Icon name="status.quest" size="sm" /> {result.order.customer}: {result.order.delivered} из {result.order.count}.
            {isOrderDone(result.order) && ' Заказ готов, плата ждёт в «Наградах»'}
          </p>
        )}

        {result.newLevel && (
          <motion.p
            initial={still ? false : { scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 260, damping: 13, delay: 1.7 }}
            className="mt-3 text-lg font-bold text-amber-700 dark:text-amber-300"
          >
            <Icon name="status.quality" size="md" /> Новый уровень: {result.newLevel}
          </motion.p>
        )}
        {result.rareSeed && (
          <p className="mt-3 text-sm font-medium text-surface-700 dark:text-surface-200"><Icon name="ui.rewards" size="sm" /> В корзине нашлось редкое семя</p>
        )}

        <div className="mt-3 rounded-xl bg-surface-50 px-3 py-2 dark:bg-surface-700">
          {worst && !showDiary && <p className="text-sm text-surface-700 dark:text-surface-200"><b>{worst.title}: −{Math.round(-worst.points)}% качества.</b> {worst.advice}</p>}
          {showDiary && (
            <div className="space-y-4 text-left">
              <QualityBreakdown report={result.report} />
              <DiaryChart plant={result.plant} />
            </div>
          )}
          <button type="button" aria-expanded={showDiary} onClick={() => setShowDiary(!showDiary)} className="min-h-9 w-full text-sm font-medium text-primary-700 underline dark:text-primary-300">{showDiary ? 'Свернуть' : 'Как рос этот урожай'}</button>
          {result.quality < REVIEW_BELOW && <ReviewButton plant={result.plant} className="mt-1" />}
        </div>

        <Button variant="primary" className="w-full mt-4" onClick={close}>Забрать</Button>
      </motion.div>
    </div>
  );
};
