import { useNavigate } from 'react-router-dom';
import { getSettingsLink } from '../../utils/settingsLink';
import { useNow } from '../../hooks/useNow';
import { useNotification } from '../../hooks/useNotification';
import { useGameStore } from '../../store/gameStore';
import { usePlantStore } from '../../store/plantStore';
import { getMulchCost } from '../../store/storm';
import { formatCoins } from '../../utils/formatCoins';
import { formatMinutes } from '../../utils/growthTime';
import { getExposure, getGround, getStormIcon, isAnnounced, isGlassReady, isStormOn, isThreat, SAFE_BELOW, SHELTERS, STORMS } from '../../utils/storm';
import type { ShelterId } from '../../utils/storm';
import { Button, Icon } from '../UI';

const clock = (at: number) => new Date(at).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
const plural = (n: number) => (n % 10 === 1 && n % 100 !== 11 ? 'растение' : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? 'растения' : 'растений');

/** Чем закончилась прошедшая непогода */
const Report = () => {
  const report = useGameStore((s) => s.stormReport);
  const close = useGameStore((s) => s.closeStormReport);
  if (!report) return null;
  const { kind, safe, hurt, hard, isAway } = report;
  const text = [
    hurt > 0 && `Без защиты осталось: ${hurt} ${plural(hurt)}. Рост замедлился, качество чуть ниже.`,
    safe > 0 && `Под защитой: ${safe} ${plural(safe)}.`,
    hard > 0 && `Закалилось: ${hard}. Следующую непогоду они перенесут легче, качество +1.`,
    isAway && 'Вас не было в игре, поэтому непогода прошла без потерь.',
  ].filter(Boolean).join(' ');
  return (
    <section className="mt-3 rounded-xl bg-primary-50 p-3 text-sm dark:bg-primary-900/30" aria-label="Итог непогоды">
      <p className="font-bold">{STORMS[kind].name}: всё позади</p>
      <p className="mt-0.5">{text}</p>
      <button type="button" className="mt-1 min-h-9 font-medium text-primary-700 underline dark:text-primary-300" onClick={close}>Понятно</button>
    </section>
  );
};

/** Большая непогода: когда придёт, чем опасна и как приготовиться */
export const StormCard = () => {
  const now = useNow(10_000);
  const navigate = useNavigate();
  const { success, error } = useNotification();
  const game = useGameStore();
  const plants = usePlantStore((s) => s.plants);
  const { storm, shelters, selectedEquipment: gear, compost, profile } = game;
  const ground = getGround(gear.boxId);
  if (!isAnnounced(storm, now) || !isThreat(storm.kind, ground)) return <Report />;

  const info = STORMS[storm.kind];
  const isOn = isStormOn(storm, now);
  const exposed = plants.filter((p) => getExposure(storm, p, gear) > SAFE_BELOW).length;
  const mulch = getMulchCost(compost, plants.length, now);
  const list = ground === 'glass' ? info.shelters.filter((id) => id !== 'cover' || !gear.heaterId) : info.shelters;

  const act = (id: ShelterId) => () => {
    const { price, name } = SHELTERS[id];
    if (id !== 'mulch' && !shelters.includes(id) && !game.buyShelter(id)) return error(`Не хватает монет: ${name.toLowerCase()} стоит ${price}`);
    if (useGameStore.getState().useShelter(id, plants.length)) success(`Готово: ${name.toLowerCase()}`);
    else error(id === 'mulch' ? 'Не хватает монет на солому' : 'Не получилось');
  };

  return (
    <>
      <Report />
      <section className="mt-3 rounded-xl border-2 border-amber-300 bg-amber-50 p-3 text-sm text-surface-800 dark:border-amber-700 dark:bg-amber-900/20 dark:text-surface-100" aria-label="Непогода">
        <div className="flex items-center gap-3">
          <Icon name={getStormIcon(storm.kind)} size="xl" />
          <div className="min-w-0 flex-1">
            <p className="text-base font-bold leading-tight">{info.name}</p>
            <p>{isOn ? `Идёт, ещё ${formatMinutes((storm.until - now) / 60_000)}` : `В ${clock(storm.at)}, через ${formatMinutes((storm.at - now) / 60_000)}. Продлится ${formatMinutes((storm.until - storm.at) / 60_000)}`}</p>
          </div>
        </div>
        <p className="mt-2">{info.danger}</p>
        {ground === 'glass' && (isGlassReady(storm.kind, gear)
          ? <p className="mt-2 font-medium text-primary-700 dark:text-primary-300">{storm.kind === 'frost' ? 'Обогреватель включён, теплица готова.' : 'Проветривание включено, теплица готова.'}</p>
          : (
            <Button size="sm" className="mt-2 w-full" onClick={() => navigate(storm.kind === 'frost' ? (gear.heaterId ? getSettingsLink('heater') : '/shop?category=heaters') : '/shop?category=ventilations')}>
              {storm.kind === 'frost' ? (gear.heaterId ? 'Включить обогреватель' : 'Выбрать обогреватель') : 'Выбрать вытяжку'}
            </Button>
          ))}
        {(ground === 'open' || !isGlassReady(storm.kind, gear)) && (
          <ul className="mt-2 space-y-2">
            {list.map((id) => {
              const isDone = storm.done.includes(id);
              const isOwned = shelters.includes(id);
              const price = id === 'mulch' ? mulch.coins : isOwned ? 0 : SHELTERS[id].price;
              const note = id === 'mulch' ? (mulch.coins > 0 ? 'Солома, на один раз' : 'Возьмём ботву из компоста') : isOwned ? 'Уже есть' : 'Покупается один раз';
              return (
                <li key={id} className="flex flex-wrap items-center justify-end gap-x-2 gap-y-1">
                  <span className="min-w-[8rem] flex-1"><b className="block leading-tight">{SHELTERS[id].name}</b><span className="text-xs text-surface-600 dark:text-surface-300">{isDone ? 'Приготовлено' : note}</span></span>
                  {isDone
                    ? <Icon name="common.success" size="md" />
                    : <Button size="sm" disabled={plants.length === 0 || profile.coins < price} ariaLabel={SHELTERS[id].action} onClick={act(id)}>{SHELTERS[id].action}{price > 0 && <> <Icon name="common.coins" size="sm" /> {formatCoins(price)}</>}</Button>}
                </li>
              );
            })}
          </ul>
        )}
        {storm.kind === 'heat' && <p className="mt-2 text-xs">Земля, политая перед жарой, тоже защищает.</p>}
        {storm.kind === 'rain' && ground === 'open' && <p className="mt-2 text-xs">Не поливайте перед ливнем: сухая земля впитает лишнюю воду.</p>}
        {storm.kind === 'wind' && ground === 'open' && <p className="mt-2 text-xs">Росткам и уже подвязанным кустам ветер не страшен.</p>}
        {plants.length > 0 && <p className="mt-2 font-bold">{exposed === 0 ? 'Все растения готовы к непогоде' : `Пока без защиты: ${exposed} ${plural(exposed)}`}</p>}
        <label className="mt-2 flex min-h-9 items-center gap-2">
          <input type="checkbox" className="h-5 w-5 accent-primary-600" checked={game.stormAlert} onChange={(e) => game.setStormAlert(e.target.checked)} />
          Пусть бот предупреждает о непогоде
        </label>
      </section>
    </>
  );
};
