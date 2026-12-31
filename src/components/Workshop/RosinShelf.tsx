import { useNotification } from '../../hooks/useNotification';
import { useGameStore } from '../../store/gameStore';
import { ContestLink } from '../Contest/ContestLink';
import { ScentText } from '../Scent/ScentText';
import { Button, Card } from '../UI';
import { getKind, getStrainName, ROSIN_NAMES } from '../../utils/rosin';

/** Банка розина: чем выше качество, тем он светлее */
const Jar = ({ quality }: { quality: number }) => {
  const color = quality >= 85 ? '#ffd766' : quality >= 65 ? '#f0a92b' : quality >= 45 ? '#c47a1e' : '#7f4a16';
  return (
    <svg viewBox="-20 -20 40 40" className="w-12 h-12 shrink-0" aria-hidden="true">
      <ellipse cy={16} rx={14} ry={2} fill="#1b2430" opacity={0.15} />
      <path d="M -13 -6 H 13 V 11 Q 13 16 8 16 H -8 Q -13 16 -13 11 Z" fill="#e6f3f6" stroke="#6d8b96" strokeWidth={1.4} />
      <path d="M -11.4 3 Q -4 -1 2 2.4 T 11.4 2 V 10.6 Q 11.4 14.4 7.6 14.4 H -7.6 Q -11.4 14.4 -11.4 10.6 Z" fill={color} />
      <rect x={-14.4} y={-13} width={28.8} height={8} rx={2} fill="#3b4354" stroke="#232a3b" strokeWidth={1.2} />
      <path d="M -9 -1 V 9" stroke="#fff" strokeWidth={2} strokeLinecap="round" opacity={0.7} />
    </svg>
  );
};

export const RosinShelf = () => {
  const { rosin, rosinStats, sellRosin } = useGameStore();
  const { success } = useNotification();
  const total = rosin.reduce((sum, jar) => sum + jar.coins, 0);
  const sell = (id?: string) => {
    const coins = sellRosin(id);
    if (coins) success(`Розин продан: +${coins} монет`);
  };

  return (
    <div className="space-y-3">
      <ContestLink />
      {rosinStats.presses > 0 && (
        <p className="text-sm text-surface-600 dark:text-surface-300 tabular-nums">
          Отжимов: {rosinStats.presses}, розина: {rosinStats.grams.toLocaleString('ru-RU')} г, лучшее качество: {rosinStats.bestQuality}%
        </p>
      )}
      {rosin.length === 0 ? (
        <Card><p className="text-sm text-surface-600 dark:text-surface-300">Розина пока нет. Высушите канну и отожмите её на прессе.</p></Card>
      ) : (
        <>
          {rosin.length > 1 && <Button variant="success" className="w-full" onClick={() => sell()}>Продать всё: +{total} монет</Button>}
          {[...rosin].reverse().map((jar) => (
            <Card key={jar.id} className="flex items-center gap-3">
              <Jar quality={jar.quality} />
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-surface-800 dark:text-surface-100">{getStrainName(jar.strainId)}</p>
                <p className="text-xs text-surface-600 dark:text-surface-300 tabular-nums">{ROSIN_NAMES[getKind(jar)]}, {jar.grams.toLocaleString('ru-RU')} г, качество {jar.quality}%</p>
                {jar.scent !== undefined && <p className="text-xs text-surface-600 dark:text-surface-300">Запах: <ScentText strainId={jar.strainId} strength={jar.scent} /></p>}
              </div>
              <Button size="sm" variant="outline" onClick={() => sell(jar.id)}>+{jar.coins}</Button>
            </Card>
          ))}
        </>
      )}
    </div>
  );
};
