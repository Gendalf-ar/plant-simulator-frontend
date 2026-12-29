import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { getInitData } from '../api/http';
import type { WheelInfo } from '../api/wheelApi';
import { Button, Card, Icon, TabBar } from '../components/UI';
import { Confetti } from '../components/Wheel/Confetti';
import { PrizeChoice } from '../components/Wheel/PrizeChoice';
import { WheelDisc } from '../components/Wheel/WheelDisc';
import { describeSector, describeWin } from '../data/wheel';
import { useNotification } from '../hooks/useNotification';
import { useNow } from '../hooks/useNow';
import { useGameStore } from '../store/gameStore';
import { isChoosing, useWheelStore } from '../store/wheelStore';
import { formatMinutes } from '../utils/growthTime';
import { prepareTicks } from '../utils/wheelTick';

const MUTED = 'text-xs text-surface-500 dark:text-surface-400';

/** Полоска до вращения, на котором главный приз выпадет точно */
const Guarantee = ({ misses, guarantee }: { misses: number; guarantee: number }) => {
  const left = guarantee - misses;
  return (
    <Card>
      <p className="text-sm font-semibold text-surface-800 dark:text-surface-100">
        {left === 1 ? 'Следующее вращение принесёт главный приз' : `До верного главного приза осталось вращений: ${left}`}
      </p>
      <div className="meter mt-2 h-2 w-full" role="progressbar" aria-label="До главного приза" aria-valuemin={0} aria-valuemax={guarantee} aria-valuenow={misses}>
        <div className="bg-amber-500" style={{ width: `${(misses / guarantee) * 100}%` }} />
      </div>
      <p className={`mt-1 ${MUTED}`}>Может выпасть и раньше. Пропущенные дни счёт не сбрасывают.</p>
    </Card>
  );
};

const Chances = ({ sectors }: Pick<WheelInfo, 'sectors'>) => (
  <Card>
    <h2 className="font-semibold text-surface-800 dark:text-surface-100">Шансы</h2>
    <ul className="mt-2 space-y-1.5 text-sm text-surface-700 dark:text-surface-200">
      {[...sectors].sort((a, b) => b.chance - a.chance).map((sector) => {
        const { icon, label } = describeSector(sector);
        return (
          <li key={sector.id} className="flex items-center gap-2">
            <Icon name={icon} size="sm" />
            <span className="min-w-0 flex-1">{label}</span>
            <span className="font-bold tabular-nums">{sector.chance}%</span>
          </li>
        );
      })}
    </ul>
    <p className={`mt-2 ${MUTED}`}>Монет тем больше, чем выше ваш уровень. Что выпадет, решает сервер. Вещи главного приза нельзя выставить на барахолку.</p>
  </Card>
);

/** Колесо удачи: одно бесплатное вращение в день */
export const Wheel = () => {
  const { info, failed, refresh, spin, collect, choose } = useWheelStore();
  const isTrial = useGameStore((s) => s.devMode || s.betaMode);
  const { success, error } = useNotification();
  const now = useNow(30_000);
  const [phase, setPhase] = useState<'idle' | 'asking' | 'spinning'>('idle');
  const [target, setTarget] = useState<{ key: number; index: number } | null>(null);
  const [isSkipped, setSkipped] = useState(false);
  const [isParty, setParty] = useState(false);
  const spins = useRef(0);
  useEffect(() => void refresh(), [refresh]);

  const isBusy = phase !== 'idle';
  // Пока колесо крутится, итог уже известен, но показывать его рано
  const misses = !info ? 0 : phase === 'spinning' ? Math.max(0, info.misses - 1) : info.misses;
  const win = info?.last?.isToday && !isBusy ? describeWin(info.last) : null;

  const handleSpin = async () => {
    if (isBusy) return;
    prepareTicks();
    setPhase('asking');
    setSkipped(false);
    setParty(false);
    const isDone = await spin();
    const { info: next } = useWheelStore.getState();
    const index = next?.sectors.findIndex((sector) => sector.id === next.last?.sector) ?? -1;
    if (!isDone || index < 0) {
      setPhase('idle');
      error('Не получилось. Проверьте связь и попробуйте ещё раз');
      void refresh();
      return;
    }
    spins.current += 1;
    setPhase('spinning');
    setTarget({ key: spins.current, index });
  };

  const handleStop = () => {
    setPhase('idle');
    const last = useWheelStore.getState().info?.last;
    if (last?.options) setParty(true);
    else void collect();
  };

  const handleChoose = async (id: string) => {
    if (await choose(id)) success('Приз в инвентаре');
    else error('Не получилось. Проверьте связь и попробуйте ещё раз');
  };

  return (
    <div className="min-h-screen bg-gradient-green pb-28">
      <div className="mx-auto max-w-md space-y-3 px-4 py-6">
        <div className="flex items-center gap-3">
          <Link to="/rewards" aria-label="Назад к наградам" className="tile h-10 w-10 shrink-0"><Icon name="common.back" size="sm" /></Link>
          <h1 className="page-title">Колесо удачи</h1>
        </div>
        {!info ? (
          <Card>
            <p className="text-sm text-surface-600 dark:text-surface-300">
              {!getInitData() ? 'Колесо доступно в Telegram: что выпадет, решает сервер.' : failed ? 'Нет связи с сервером.' : 'Готовим колесо…'}
            </p>
            {failed && <Button size="sm" className="mt-3" onClick={() => void refresh()}>Попробовать снова</Button>}
          </Card>
        ) : (
          <>
            <button type="button" className="block w-full" aria-label={phase === 'spinning' ? 'Показать результат сразу' : 'Колесо'} tabIndex={phase === 'spinning' ? 0 : -1} onClick={() => phase === 'spinning' && setSkipped(true)}>
              <WheelDisc sectors={info.sectors} start={Math.max(0, info.sectors.findIndex(({ id }) => id === info.last?.sector))} target={target} onStop={handleStop} isSkipped={isSkipped} />
            </button>

            <div className="min-h-[5.5rem] text-center" aria-live="polite">
              {phase === 'spinning' ? <p className="pt-3 text-sm text-surface-600 dark:text-surface-300">Нажмите на колесо, чтобы не ждать</p>
                : !info.isOpen ? (
                  <p className="pt-2 text-sm text-surface-700 dark:text-surface-200">
                    {isTrial ? 'В пробном саду колесо не крутится. Вернуться в обычный сад можно в профиле.' : 'Колесо пока закрыто. Поиграйте несколько минут, чтобы сад сохранился на сервере, и возвращайтесь.'}
                  </p>
                ) : info.canSpin || phase === 'asking' ? (
                  <>
                    <Button variant="reward" size="lg" className="w-full" disabled={isBusy} onClick={() => void handleSpin()}>{isBusy ? 'Раскручиваем…' : 'Крутить'}</Button>
                    <p className={`mt-2 ${MUTED}`}>Одно бесплатное вращение в день</p>
                  </>
                ) : (
                  <>
                    {win && <p className="text-lg font-bold text-surface-800 dark:text-surface-100">Ваш выигрыш: {win}</p>}
                    <p className="mt-1 text-sm text-surface-600 dark:text-surface-300">Снова крутить можно через {formatMinutes(Math.max(1, (info.nextAt - now) / 60_000))}</p>
                  </>
                )}
            </div>

            <Guarantee misses={misses} guarantee={info.guarantee} />
            <Chances sectors={info.sectors} />
          </>
        )}
      </div>
      {isParty && <Confetti />}
      {isChoosing(info) && !isBusy && <PrizeChoice options={info!.last!.options!} bag={info!.last!.bag ?? 0} onChoose={handleChoose} />}
      <TabBar />
    </div>
  );
};
