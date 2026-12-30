import { getNow } from '../utils/clock';
import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { loadGarden } from '../api/friendsApi';
import type { FriendGarden, HelpResult } from '../api/friendsApi';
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

/** В гостях у друга: посмотреть сад, полить его раз в день и подсказать, что с растением */
export const FriendVisit = () => {
  const id = Number(useParams().id);
  const { info, refresh, help } = useFriendsStore();
  const { success, error } = useNotification();
  const [garden, setGarden] = useState<FriendGarden | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [busy, setBusy] = useState(false);
  const [opened, setOpened] = useState<number | null>(null);

  useEffect(() => {
    let isOpen = true;
    loadGarden(id).then((g) => { if (isOpen) setGarden(g); }, () => { if (isOpen) setFailed(true); });
    return () => { isOpen = false; };
  }, [id, attempt]);
  useEffect(() => void refresh(), [refresh]);

  const view = useMemo(() => garden && buildGardenView(garden), [garden]);
  const friend = info?.friends.find((f) => f.id === id);

  const water = async () => {
    setBusy(true);
    const result = await help(id);
    setBusy(false);
    if (result === null) return error('Нет связи с сервером, попробуйте позже');
    if (result !== 'helped') return error(REFUSALS[result]);
    setGarden((g) => g && { ...g, plants: g.plants.map((p) => ({ ...p, waterLevel: 100, troubles: p.troubles?.filter((t) => t !== 'dry') })) });
    const coins = useFriendsStore.getState().info?.helps.filter((h) => h.role === 'guest').at(-1)?.coins ?? 0;
    success(coins > 0 ? `Сад полит! Вам +${coins} монет` : 'Сад полит!');
  };

  const markAdvised = (index: number, trouble: TroubleId) =>
    setGarden((g) => g && { ...g, plants: g.plants.map((p, i) => (i === index ? { ...p, advised: [...(p.advised ?? []), trouble] } : p)) });

  const refusal = !garden || !info ? null
    : garden.plants.length === 0 ? REFUSALS.empty
    : friend?.nextHelpAt ? getWaitText(friend.nextHelpAt)
    : info.helpsLeft === 0 ? REFUSALS.limit : null;

  return (
    <div className="min-h-screen bg-gradient-green pb-28">
      <div className="max-w-md mx-auto px-4 py-6 space-y-3">
        <div className="flex items-center gap-3">
          <Link to="/rewards?tab=friends" aria-label="Назад к друзьям" className="tile w-10 h-10 shrink-0"><Icon name="common.back" size="sm" /></Link>
          {garden && <Avatar name={garden.name} frame={garden.frame} className="mx-1 h-11 w-11 text-lg" />}
          <div className="min-w-0 flex-1">
            <h1 className="page-title truncate">{garden?.name ?? 'В гостях'}</h1>
            {garden && <p className="text-xs text-surface-600 dark:text-surface-300">Уровень {garden.level}</p>}
          </div>
        </div>

        {view && garden ? (
          <>
            <div inert><GardenScene onPlantClick={noop} onNeed={noop} visit={view} /></div>
            <Card>
              <Button className="w-full" size="lg" onClick={water} disabled={busy || !info || refusal !== null}>
                <Icon name="status.water" size="md" /> Полить сад
              </Button>
              <p className="mt-2 text-center text-sm text-surface-600 dark:text-surface-300" aria-live="polite">
                {refusal ?? 'Растения друга немного подрастут, а монеты получите вы оба.'}
              </p>
            </Card>
            {garden.plants.length > 0 && (
              <Card>
                <p className="font-semibold text-surface-800 dark:text-surface-100">Что растёт: {garden.plants.length}</p>
                {garden.plants.some((p) => p.troubles?.length) && (
                  <p className="mt-1 text-xs text-surface-600 dark:text-surface-300">
                    Кому-то здесь плохо. Осмотрите растение и подскажите другу, что делать. Угадаете с первого раза – станете лучше разбираться в теме.
                  </p>
                )}
                <ul>
                  {garden.plants.map((plant, i) => (
                    <li key={i} className="border-b border-surface-100 py-2 text-sm last:border-0 dark:border-surface-700">
                      <div className="flex justify-between gap-3">
                      <span className="min-w-0 break-words font-medium text-surface-800 dark:text-surface-100">{plant.ownName ?? findStrain(plant.strainId)?.name ?? 'Растение'}</span>
                      <span className="shrink-0 text-surface-500 dark:text-surface-400">{getStageLabel(plant.stage, plant.variety)}</span>
                      </div>
                      {!!plant.troubles?.length && (
                        <div className="mt-1 flex items-center justify-between gap-3">
                          {plant.troubles.every((t) => plant.advised?.includes(t))
                            ? <span className="min-w-0 text-primary-700 dark:text-primary-300">✓ Хозяину подсказали</span>
                            : <span className="min-w-0 text-amber-800 dark:text-amber-200">{TROUBLES[plant.troubles.find((t) => !plant.advised?.includes(t))!].sign}</span>}
                          <button type="button" aria-expanded={opened === i} className="chip shrink-0" onClick={() => setOpened(opened === i ? null : i)}>{opened === i ? 'Свернуть' : 'Осмотреть'}</button>
                        </div>
                      )}
                      {opened === i && !!plant.troubles?.length && <FriendExam friendId={id} index={i} plant={plant} onAdvised={(t) => markAdvised(i, t)} />}
                    </li>
                  ))}
                </ul>
              </Card>
            )}
            <p className="text-center text-xs text-surface-500 dark:text-surface-400">Сад показан таким, каким друг оставил его в последний раз.</p>
          </>
        ) : (
          <Card className="text-center">
            <p className="text-sm text-surface-600 dark:text-surface-300">{failed ? 'Не получилось открыть сад друга.' : 'Идём в гости…'}</p>
            {failed && <Button size="sm" className="mt-2" onClick={() => { setFailed(false); setAttempt(attempt + 1); }}>Повторить</Button>}
          </Card>
        )}
      </div>
      <TabBar />
    </div>
  );
};
