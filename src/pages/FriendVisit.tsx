import { getNow } from '../utils/clock';
import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { loadGarden } from '../api/friendsApi';
import { loadPlayerGarden } from '../api/playersApi';
import type { FriendGarden, GuestPlant, HelpResult } from '../api/friendsApi';
import GardenScene from '../components/Garden/GardenScene';
import { Button, Card, Icon, TabBar } from '../components/UI';
import { FriendExam } from '../components/Plant/FriendExam';
import { TROUBLES } from '../data/knowledge';
import { Avatar } from '../components/UI/Avatar';
import { findStrain } from '../config/seeds/registry';
import type { TroubleId } from '../data/knowledge';
import { getStageLabel } from '../data/stageLabels';
import { useNotification } from '../hooks/useNotification';
import { useFriendsStore } from '../store/friendsStore';
import { buildGardenView } from '../utils/gardenView';

const noop = () => {};
/** Сколько места оставить сверху и снизу картинки, точек экрана */
const SCENE_EDGES = { top: 14, bottom: 14 };

const REFUSALS: Record<Exclude<HelpResult, 'helped'>, string> = {
  wait: 'Сегодня вы уже полили этот сад',
  limit: 'Сегодня вы помогли всем, кому могли. Приходите завтра',
  full: 'Этот сад сегодня уже полили другие друзья',
  empty: 'В саду пока ничего не растёт',
};

const getWaitText = (nextAt: number) => {
  const hours = Math.ceil((nextAt - getNow()) / 3_600_000);
  return hours > 1 ? `Сад полит. Снова можно через ${hours} ч` : 'Сад полит. Снова можно меньше чем через час';
};

/** В гостях у друга: посмотреть сад, полить его раз в день и подсказать, что с растением. Создатель игры у любого игрока только смотрит */
export const FriendVisit = ({ isViewOnly = false }: { isViewOnly?: boolean }) => {
  const params = useParams();
  const id = Number(params.id);
  const key = params.key ?? '';
  const { info, refresh, help } = useFriendsStore();
  const { success, error } = useNotification();
  const [garden, setGarden] = useState<FriendGarden | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [busy, setBusy] = useState(false);
  const [opened, setOpened] = useState<number | null>(null);

  useEffect(() => {
    let isOpen = true;
    (isViewOnly ? loadPlayerGarden(key) : loadGarden(id)).then((g) => { if (isOpen) setGarden(g); }, () => { if (isOpen) setFailed(true); });
    return () => { isOpen = false; };
  }, [id, key, isViewOnly, attempt]);
  useEffect(() => { if (!isViewOnly) void refresh(); }, [refresh, isViewOnly]);

  // Во втором саду всё то же самое, кроме растений и оборудования
  const [isSecond, setIsSecond] = useState(false);
  const here = useMemo(() => (garden && isSecond && garden.second ? { ...garden, ...garden.second } : garden), [garden, isSecond]);
  /** Растения друга сервер считает подряд: сначала первый сад, за ним второй */
  const shift = garden && isSecond ? garden.plants.length : 0;
  const view = useMemo(() => here && buildGardenView(here), [here]);
  const friend = info?.friends.find((f) => f.id === id);

  const changePlants = (change: (plants: GuestPlant[]) => GuestPlant[], isBoth: boolean) => setGarden((g) => g && {
    ...g,
    ...((isBoth || !isSecond) && { plants: change(g.plants) }),
    ...(g.second && (isBoth || isSecond) && { second: { ...g.second, plants: change(g.second.plants) } }),
  });

  const water = async () => {
    setBusy(true);
    const result = await help(id);
    setBusy(false);
    if (result === null) return error('Нет связи с сервером, попробуйте позже');
    if (result !== 'helped') return error(REFUSALS[result]);
    changePlants((plants) => plants.map((p) => ({ ...p, waterLevel: 100, troubles: p.troubles?.filter((t) => t !== 'dry') })), true);
    const coins = useFriendsStore.getState().info?.helps.filter((h) => h.role === 'guest').at(-1)?.coins ?? 0;
    success(coins > 0 ? `Сад полит! Вам +${coins} монет` : 'Сад полит!');
  };

  const markAdvised = (index: number, trouble: TroubleId) =>
    changePlants((plants) => plants.map((p, i) => (i === index ? { ...p, advised: [...(p.advised ?? []), trouble] } : p)), false);

  const refusal = !garden || !info ? null
    : garden.plants.length + (garden.second?.plants.length ?? 0) === 0 ? REFUSALS.empty
    : friend?.nextHelpAt ? getWaitText(friend.nextHelpAt)
    : info.helpsLeft === 0 ? REFUSALS.limit : null;

  return (
    <div className="min-h-screen bg-gradient-green pb-28">
      <div className="max-w-md mx-auto px-4 py-6 space-y-3">
        <div className="flex items-center gap-3">
          <Link to={isViewOnly ? '/players' : '/rewards?tab=friends'} aria-label={isViewOnly ? 'Назад к списку' : 'Назад к друзьям'} className="tile w-10 h-10 shrink-0"><Icon name="common.back" size="sm" /></Link>
          {garden && <Avatar name={garden.name} frame={garden.frame} className="mx-1 h-11 w-11 text-lg" />}
          <div className="min-w-0 flex-1">
            <h1 className="page-title truncate">{garden?.name ?? 'В гостях'}</h1>
            {garden && <p className="text-xs text-surface-600 dark:text-surface-300">Уровень {garden.level}</p>}
          </div>
        </div>

        {view && garden && here ? (
          <>
            {garden.second && (
              <div className="flex gap-2" role="group" aria-label="Какой сад смотреть">
                {[false, true].map((second) => (
                  <button key={String(second)} type="button" aria-pressed={isSecond === second} onClick={() => { setIsSecond(second); setOpened(null); }}
                    className={`flex-1 rounded-xl py-2 text-sm font-bold shadow-card ${isSecond === second ? 'bg-primary-600 text-white' : 'bg-white text-surface-700 dark:bg-surface-800 dark:text-surface-200'}`}>Сад {second ? 2 : 1}</button>
                ))}
              </div>
            )}
            <div inert className="h-[60svh] min-h-[400px] overflow-hidden rounded-2xl shadow-card-hover ring-4 ring-white dark:ring-surface-700">
              <GardenScene onPlantClick={noop} onNeed={noop} visit={view} full={SCENE_EDGES} />
            </div>
            {!isViewOnly && <Card>
              <Button className="w-full" size="lg" onClick={water} disabled={busy || !info || refusal !== null}>
                <Icon name="status.water" size="md" /> Полить сад
              </Button>
              <p className="mt-2 text-center text-sm text-surface-600 dark:text-surface-300" aria-live="polite">
                {refusal ?? 'Растения друга немного подрастут, а монеты получите вы оба.'}
              </p>
            </Card>}
            {here.plants.length > 0 && (
              <Card>
                <p className="font-semibold text-surface-800 dark:text-surface-100">Что растёт: {here.plants.length}</p>
                {!isViewOnly && here.plants.some((p) => p.troubles?.length) && (
                  <p className="mt-1 text-xs text-surface-600 dark:text-surface-300">
                    Кому-то здесь плохо. Осмотрите растение и подскажите другу, что делать. Угадаете с первого раза – станете лучше разбираться в теме.
                  </p>
                )}
                <ul>
                  {here.plants.map((plant, i) => (
                    <li key={i} className="border-b border-surface-100 py-2 text-sm last:border-0 dark:border-surface-700">
                      <div className="flex justify-between gap-3">
                      <span className="min-w-0 break-words font-medium text-surface-800 dark:text-surface-100">{plant.ownName ?? findStrain(plant.strainId)?.name ?? 'Растение'}</span>
                      <span className="shrink-0 text-surface-500 dark:text-surface-400">{getStageLabel(plant.stage, plant.variety)}</span>
                      </div>
                      {isViewOnly && (
                        <p className="text-xs text-surface-600 dark:text-surface-300">Здоровье {Math.round(plant.health)}%, воды {Math.round(plant.waterLevel)}%{plant.troubles?.length ? <span className="font-semibold text-amber-800 dark:text-amber-200">. {plant.troubles.map((t) => TROUBLES[t]?.cause).filter(Boolean).join(', ')}</span> : null}</p>
                      )}
                      {!isViewOnly && !!plant.troubles?.length && (
                        <div className="mt-1 flex items-center justify-between gap-3">
                          {plant.troubles.every((t) => plant.advised?.includes(t))
                            ? <span className="min-w-0 text-primary-700 dark:text-primary-300">✓ Хозяину подсказали</span>
                            : <span className="min-w-0 text-amber-800 dark:text-amber-200">{TROUBLES[plant.troubles.find((t) => !plant.advised?.includes(t))!].sign}</span>}
                          <button type="button" aria-expanded={opened === i} className="chip shrink-0" onClick={() => setOpened(opened === i ? null : i)}>{opened === i ? 'Свернуть' : 'Осмотреть'}</button>
                        </div>
                      )}
                      {opened === i && !!plant.troubles?.length && <FriendExam friendId={id} index={shift + i} plant={plant} onAdvised={(t) => markAdvised(i, t)} />}
                    </li>
                  ))}
                </ul>
              </Card>
            )}
            <p className="text-center text-xs text-surface-500 dark:text-surface-400">Сад показан таким, каким {isViewOnly ? 'игрок оставил' : 'друг оставил'} его в последний раз.</p>
          </>
        ) : (
          <Card className="text-center">
            <p className="text-sm text-surface-600 dark:text-surface-300">{failed ? 'Не получилось открыть сад.' : 'Идём в гости…'}</p>
            {failed && <Button size="sm" className="mt-2" onClick={() => { setFailed(false); setAttempt(attempt + 1); }}>Повторить</Button>}
          </Card>
        )}
      </div>
      <TabBar />
    </div>
  );
};
