import { useState } from 'react';
import type { GuestPlant } from '../../api/friendsApi';
import { THEMES, TROUBLES } from '../../data/knowledge';
import type { TroubleId } from '../../data/knowledge';
import { DETAILS } from '../../data/troubles';
import { useNotification } from '../../hooks/useNotification';
import { useFriendsStore } from '../../store/friendsStore';
import { useGameStore } from '../../store/gameStore';
import { getKnowledge } from '../../utils/knowledge';
import { Button } from '../UI';
import { Guess } from './Guess';

interface FriendExamProps {
  /** Номер дружбы */
  friendId: number;
  /** Номер растения на показе */
  index: number;
  plant: GuestPlant;
  onAdvised: (trouble: TroubleId) => void;
}

/** Осмотр растения друга: назвать причину и оставить хозяину подсказку */
export const FriendExam = ({ friendId, index, plant, onAdvised }: FriendExamProps) => {
  const game = useGameStore();
  const tip = useFriendsStore((s) => s.tip);
  const tipsLeft = useFriendsStore((s) => s.info?.tipsLeft ?? 0);
  const { success, error } = useNotification();
  const troubles = plant.troubles ?? [];
  const [picked, setPicked] = useState(troubles.find((t) => !plant.advised?.includes(t)) ?? troubles[0]);
  /** Названные причины: true – с первого раза */
  const [named, setNamed] = useState<Partial<Record<TroubleId, boolean>>>({});
  const [busy, setBusy] = useState(false);

  const { theme, sign, cause } = TROUBLES[picked];
  const isAdvised = !!plant.advised?.includes(picked);
  // Кто уже знает тему, причину видит сразу, как и в своём саду
  const isKnown = (id: TroubleId) => id in named || !!plant.advised?.includes(id) || getKnowledge(game, TROUBLES[id].theme).step > 0;

  const send = async () => {
    setBusy(true);
    const result = await tip(friendId, index, picked);
    setBusy(false);
    if (result === null) return error('Нет связи с сервером, попробуйте позже');
    if (result === 'limit') return error('На сегодня подсказки кончились. Приходите завтра');
    if (result === 'gone') return error('Растению уже помогли. Зайдите в сад ещё раз');
    onAdvised(picked);
    if (result === 'already') return error('Об этом другу уже сказали');
    const before = getKnowledge(game, theme).step;
    // Ошибся – ничему не научился, как и в своём саду
    if (named[picked] === false || !game.learnFromFriend(theme)) return success('Подсказка отправлена');
    const { name } = THEMES.find((t) => t.id === theme)!;
    const isGrown = getKnowledge(useGameStore.getState(), theme).step > before;
    success(isGrown ? `Подсказка отправлена. Новая ступень знаний: «${name}»` : `Подсказка отправлена. Вы лучше знаете тему «${name}»`);
  };

  return (
    <div className="mt-2 rounded-xl bg-amber-50 p-3 dark:bg-amber-900/20">
      {troubles.length > 1 && (
        <div className="mb-2 flex flex-wrap gap-1.5">
          {troubles.map((t) => <button key={t} type="button" aria-pressed={t === picked} className={`chip max-w-full whitespace-normal text-left ${t === picked ? 'chip-active' : ''}`} onClick={() => setPicked(t)}>{isKnown(t) ? TROUBLES[t].cause : TROUBLES[t].sign}</button>)}
        </div>
      )}
      {!isKnown(picked) ? (
        <Guess key={picked} plantId={`${plant.strainId}-${index}`} id={picked} others={troubles} onAnswer={(isRight) => setNamed({ ...named, [picked]: isRight })} />
      ) : (
        <>
          <p className="text-sm font-semibold text-surface-800 dark:text-surface-100">{cause}</p>
          <p className="mt-1 text-sm text-surface-700 dark:text-surface-200">{sign}. {DETAILS[picked].act}</p>
          {isAdvised
            ? <p className="mt-2 text-sm font-semibold text-primary-700 dark:text-primary-300">✓ Хозяину уже подсказали</p>
            : <Button className="mt-3 w-full" size="sm" onClick={send} disabled={busy || tipsLeft === 0}>Отправить подсказку</Button>}
          {!isAdvised && tipsLeft === 0 && <p className="mt-1 text-center text-xs text-surface-600 dark:text-surface-300">На сегодня подсказки кончились.</p>}
        </>
      )}
    </div>
  );
};
