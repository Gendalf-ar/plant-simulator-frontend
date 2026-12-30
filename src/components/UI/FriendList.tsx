import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import type { Friend, Gift } from '../../api/friendsApi';
import { openTelegramLink } from '../../api/http';
import { useNotification } from '../../hooks/useNotification';
import { useCloudStore } from '../../store/cloudStore';
import { useFriendsStore, useNewGifts } from '../../store/friendsStore';
import { useGameStore } from '../../store/gameStore';
import { Button } from './Button';
import { Card } from './Card';
import { Icon } from './Icon';

const INVITE_TEXT = 'Давай выращивать сад вместе! По этой ссылке тебя ждёт подарок – 100 монет.';

const GiftCard = ({ gift }: { gift: Gift }) => {
  const receiveGift = useGameStore((s) => s.receiveGift);
  const { success } = useNotification();
  const handleReceive = () => {
    if (receiveGift(gift.id, gift.coins)) success(`Подарок получен: +${gift.coins} монет`);
  };

  return (
    <Card className="border-l-4 border-green-500 flex items-center gap-3">
      <Icon name="nav.rewards" size="lg" />
      <div className="flex-1 min-w-0">
        <p className="font-semibold text-surface-800 dark:text-surface-100">+{gift.coins} монет</p>
        <p className="text-xs text-surface-600 dark:text-surface-300 break-words">
          {gift.kind === 'welcome' ? `Вы пришли по приглашению. Вас позвал игрок ${gift.friendName}` : `${gift.friendName}: первый урожай собран`}
        </p>
      </div>
      <Button size="sm" variant="reward" onClick={handleReceive}>Забрать</Button>
    </Card>
  );
};

const FriendRow = ({ friend }: { friend: Friend }) => {
  const remove = useFriendsStore((s) => s.remove);
  const { error } = useNotification();
  const [confirming, setConfirming] = useState(false);
  const handleRemove = async () => {
    if (!(await remove(friend.id))) error('Нет связи с сервером, попробуйте позже');
  };

  return (
    <li className="flex items-center gap-3 py-2 border-b border-surface-100 dark:border-surface-700 last:border-0">
      <span className="w-9 h-9 shrink-0 rounded-full bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 font-bold flex items-center justify-center" aria-hidden="true">
        {[...friend.name][0]?.toUpperCase()}
      </span>
      <div className="flex-1 min-w-0">
        <p className="font-medium text-surface-800 dark:text-surface-100 truncate">{friend.name}</p>
        <p className="text-xs text-surface-500 dark:text-surface-400">
          {friend.level === null ? 'Ещё не заходил в игру' : `Уровень ${friend.level}, ${friend.plants === 0 ? 'сад пуст' : friend.nextHelpAt !== null ? 'сад полит' : 'можно полить сад'}`}
        </p>
        {!!friend.sick && <p className="text-xs font-semibold text-amber-800 dark:text-amber-200">Нужен ваш совет: растений – {friend.sick}</p>}
      </div>
      {!confirming && friend.level !== null && (
        <Link to={`/friends/${friend.id}`} className="shrink-0 rounded-full bg-primary-100 px-3 py-2 text-xs font-bold text-primary-800 dark:bg-primary-900/40 dark:text-primary-200" aria-label={`Зайти в сад: ${friend.name}`}>
          В гости
        </Link>
      )}
      {confirming ? (
        <span className="flex gap-2">
          <Button size="sm" variant="danger" onClick={handleRemove}>Удалить</Button>
          <Button size="sm" variant="outline" onClick={() => setConfirming(false)}>Нет</Button>
        </span>
      ) : (
        <button type="button" className="w-8 h-9 shrink-0 text-lg leading-none text-surface-500 dark:text-surface-400" aria-label={`Удалить из друзей: ${friend.name}`} onClick={() => setConfirming(true)}>
          ×
        </button>
      )}
    </li>
  );
};

const InviteCard = ({ url }: { url: string | null }) => {
  const { success, error } = useNotification();
  const share = () => openTelegramLink(`https://t.me/share/url?url=${encodeURIComponent(url!)}&text=${encodeURIComponent(INVITE_TEXT)}`);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url!);
      success('Ссылка скопирована');
    } catch {
      error('Не удалось скопировать ссылку');
    }
  };

  return (
    <Card>
      <p className="font-semibold text-surface-800 dark:text-surface-100">Позовите друга</p>
      <p className="text-sm text-surface-600 dark:text-surface-300 mt-1">
        Новый игрок получит 100 монет сразу, а вы – 100 монет, когда он соберёт первый урожай. Подарки приходят за первых 20 друзей.
      </p>
      <p className="text-xs text-surface-500 dark:text-surface-400 mt-1">Друзья видят имя, уровень, число урожаев и сад друг друга.</p>
      {url ? (
        <div className="flex gap-2 mt-3">
          <Button className="flex-1" onClick={share}>Пригласить</Button>
          <Button variant="outline" onClick={copy}>Скопировать ссылку</Button>
        </div>
      ) : (
        <p className="text-sm text-surface-500 dark:text-surface-400 mt-3">Приглашения временно недоступны: бот не на связи.</p>
      )}
    </Card>
  );
};

/** Приглашение, подарки и друзья игрока */
export const FriendList = () => {
  const { info, failed, refresh } = useFriendsStore();
  const isOff = useCloudStore((s) => s.status === 'off');
  const gifts = useNewGifts();
  useEffect(() => void refresh(), [refresh]);

  if (isOff) {
    return <Card><p className="text-sm text-surface-600 dark:text-surface-300">Друзья доступны, когда игра открыта в Telegram.</p></Card>;
  }
  if (!info) {
    return (
      <Card className="text-center">
        <p className="text-sm text-surface-600 dark:text-surface-300">{failed ? 'Нет связи с сервером.' : 'Загружаем друзей…'}</p>
        {failed && <Button size="sm" className="mt-2" onClick={() => void refresh()}>Повторить</Button>}
      </Card>
    );
  }

  return (
    <div className="space-y-3">
      {gifts.map((gift) => <GiftCard key={gift.id} gift={gift} />)}
      <InviteCard url={info.inviteUrl} />
      <Card>
        <p className="font-semibold text-surface-800 dark:text-surface-100">Друзья: {info.friends.length}</p>
        {info.friends.length > 0 && (
          <p className="text-xs text-surface-500 dark:text-surface-400 mt-1">
            Полейте сад друга: растения подрастут, а монеты получите вы оба. {info.helpsLeft > 0 ? `Сегодня можно помочь ещё: ${info.helpsLeft}.` : 'На сегодня вы помогли всем, кому могли.'}
          </p>
        )}
        {info.friends.length > 0 ? (
          <ul>{info.friends.map((friend) => <FriendRow key={friend.id} friend={friend} />)}</ul>
        ) : (
          <p className="text-sm text-surface-500 dark:text-surface-400 mt-1">Здесь появятся те, кто откроет вашу ссылку.</p>
        )}
      </Card>
    </div>
  );
};
