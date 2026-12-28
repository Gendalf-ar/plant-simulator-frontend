import { formatCoins } from '../utils/formatCoins';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { DecorPicture } from '../components/Decor/DecorPicture';
import GardenScene from '../components/Garden/GardenScene';
import { Button, Icon, TabBar } from '../components/UI';
import { EQUIPMENT_SHOP } from '../config/equipment';
import { DECOR, DECOR_KINDS, findDecor, getDecorBonus, getDecorPlaces, getDecorsToNextBonus, isGiftOnly } from '../data/decor';
import type { DecorKind, DecorPlace } from '../data/decor';
import { useNotification } from '../hooks/useNotification';
import { withDecor } from '../store/decor';
import { useGameStore } from '../store/gameStore';

const SIDES: { place: DecorPlace; label: string }[] = [{ place: 'left', label: 'Слева' }, { place: 'right', label: 'Справа' }];
const noop = () => {};

/** Украшение сада: примерка на своём саду, покупка и расстановка */
export const Decor = () => {
  const { decor, decorOwned, buyDecor, placeDecor, clearDecor, profile } = useGameStore();
  const boxId = useGameStore((s) => s.selectedEquipment.boxId);
  const { success, error } = useNotification();
  const [kind, setKind] = useState<DecorKind>('figure');
  const [side, setSide] = useState<DecorPlace>('left');
  const [picked, setPicked] = useState<string | null>(null);

  const item = findDecor(picked);
  const place = kind === 'figure' ? side : getDecorPlaces(kind)[0];
  const isRoom = EQUIPMENT_SHOP.boxes.find((b) => b.id === boxId)?.type === 'growbox';
  const { scene } = DECOR_KINDS.find((k) => k.kind === kind)!;
  // Забор не видно в комнате, а ковёр – под открытым небом. Тогда примерка показывает другое место
  const isElsewhere = scene !== 'any' && (scene === 'room') !== isRoom;
  const sceneBox = !isElsewhere ? boxId : scene === 'room' ? 'box-growbox-medium' : 'box-open';
  const isOwned = !!item && decorOwned.includes(item.id);
  const isPlaced = !!item && decor[place] === item.id;

  const bonus = getDecorBonus(decorOwned);
  const toNext = getDecorsToNextBonus(decorOwned);

  const act = () => {
    if (!item) return;
    if (isPlaced) clearDecor(place);
    else if (isOwned) placeDecor(item.id, place);
    else if (buyDecor(item.id, place)) success(`${item.name}: куплено`);
    else error('Не получилось купить');
    if (isPlaced) setPicked(null);
  };

  const problem = !item || isOwned ? null
    : item.isPrize ? 'Награда за событие недели'
    : item.isRare ? 'Бывает в лавке редкостей'
    : item.isHoliday ? 'Дарят на Новый год'
    : profile.level < item.level ? `Откроется на ${item.level} уровне`
    : profile.coins < item.price ? `Не хватает монет: ${formatCoins(item.price - profile.coins)}` : null;

  return (
    <div className="min-h-screen bg-gradient-green pb-28">
      <div className="max-w-md mx-auto px-4 py-6">
        <div className="flex items-center gap-3 mb-3">
          <Link to="/" aria-label="Назад в сад" className="tile w-10 h-10"><Icon name="common.back" size="sm" /></Link>
          <h1 className="page-title flex-1">Украшения</h1>
          <span className="text-sm font-bold tabular-nums text-surface-800 dark:text-surface-100 bg-white dark:bg-surface-800 pl-1.5 pr-3 py-1.5 rounded-full shadow-card flex items-center gap-1">
            <Icon name="common.coins" size="md" className="-my-1" /> {formatCoins(profile.coins)}
          </span>
        </div>

        <p className="mb-3 text-sm text-surface-700 dark:text-surface-200">
          <b>{bonus > 0 ? `Качество урожая +${bonus}%.` : 'Каждые 5 украшений дают +1% к качеству урожая.'}</b>{' '}
          {toNext > 0 ? `До следующего процента украшений: ${toNext}. Считаются все собранные, даже если они не стоят в саду.` : 'Это самый большой бонус за украшения.'}
        </p>

        <div className="sticky top-0 z-20 rounded-2xl bg-white dark:bg-surface-800 shadow-card">
          <div inert>
            <GardenScene onPlantClick={noop} onNeed={noop} tryOn={{ decor: item ? withDecor(decor, item.id, place) : decor, boxId: sceneBox }} />
          </div>
          <div className="p-3 text-sm text-surface-700 dark:text-surface-200" aria-live="polite">
            {item ? (
              <div className="flex items-center gap-3">
                <span className="flex-1 min-w-0">
                  <span className="block font-bold">{item.name}</span>
                  <span className="block text-xs text-surface-500 dark:text-surface-400">{problem ?? (isPlaced ? 'Стоит в саду' : isOwned ? 'Есть у вас' : 'Так это будет выглядеть')}</span>
                </span>
                {isGiftOnly(item) && !isOwned ? <Link to={item.isPrize ? '/event' : item.isRare ? '/rarity' : '/rewards'} className="shrink-0 text-xs font-bold text-primary-700 underline underline-offset-2 dark:text-primary-300">{item.isPrize ? 'К событию' : item.isRare ? 'В лавку' : 'К наградам'}</Link> : <Button size="sm" variant={isPlaced ? 'secondary' : 'primary'} onClick={act} disabled={!!problem}>
                  {isPlaced ? 'Убрать' : isOwned ? 'Поставить' : <>Купить за {formatCoins(item.price)}</>}
                </Button>}
              </div>
            ) : 'Нажмите на украшение, чтобы примерить его.'}
          </div>
        </div>

        {isElsewhere && (
          <p className="mt-3 text-xs text-surface-600 dark:text-surface-300">
            {scene === 'room' ? 'Видно, когда экипирован гроубокс.' : 'Видно в открытом грунте и у теплицы.'} Сейчас у вас другое место, здесь показан пример.
          </p>
        )}

        <div className="mt-3 -mx-4 px-4 pb-1 flex gap-2 overflow-x-auto [scrollbar-width:none]">
          {DECOR_KINDS.map((k) => (
            <button key={k.kind} type="button" aria-pressed={kind === k.kind} className={`chip shrink-0 ${kind === k.kind ? 'chip-active' : ''}`} onClick={() => { setKind(k.kind); setPicked(null); }}>{k.label}</button>
          ))}
        </div>
        {kind === 'figure' && (
          <div className="mt-3 flex items-center gap-2 text-sm text-surface-700 dark:text-surface-200">
            Куда ставить:
            {SIDES.map(({ place: p, label }) => (
              <button key={p} type="button" aria-pressed={side === p} className={`chip ${side === p ? 'chip-active' : ''}`} onClick={() => setSide(p)}>{label}</button>
            ))}
          </div>
        )}

        <ul className="mt-3 grid grid-cols-3 gap-3">
          {DECOR.filter((d) => d.kind === kind).map((d) => {
            const owned = decorOwned.includes(d.id);
            const isLocked = !owned && profile.level < d.level;
            return (
              <li key={d.id}>
                <button
                  type="button"
                  aria-pressed={picked === d.id}
                  onClick={() => setPicked(picked === d.id ? null : d.id)}
                  className={`w-full h-full rounded-xl bg-white dark:bg-surface-800 shadow-card p-2 flex flex-col items-center gap-1 text-center text-surface-800 dark:text-surface-100 ${picked === d.id ? 'ring-2 ring-primary-500' : ''}`}
                >
                  <span className={`tile w-full aspect-square overflow-hidden ${isLocked ? 'opacity-60' : ''}`}><DecorPicture item={d} className="w-full h-full" /></span>
                  <span className="flex-1 text-xs font-bold leading-tight">{d.name}</span>
                  <span className="flex items-center gap-1 text-xs text-surface-500 dark:text-surface-400">
                    {Object.values(decor).includes(d.id) ? 'Стоит' : owned ? (isGiftOnly(d) ? 'Получено' : 'Куплено') : d.isPrize ? 'За событие' : d.isRare ? 'В лавке' : d.isHoliday ? 'На Новый год' : isLocked ? <><Icon name="status.lock" size="sm" /> {d.level} уровень</> : <><Icon name="common.coins" size="sm" /> {d.price}</>}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
      <TabBar />
    </div>
  );
};
