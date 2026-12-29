import { useState } from 'react';
import { getInitData, openTelegramLink } from '../../api/http';
import { useNotification } from '../../hooks/useNotification';
import { useFriendsStore } from '../../store/friendsStore';
import { Button } from '../UI';

interface ShareButtonProps { code: string | null; text: string; label?: string; variant?: 'primary' | 'outline' }

/** Отправляет опыт в чат Telegram. Друг откроет по ссылке те же растения */
export const ShareButton = ({ code, text, label = 'Отправить другу', variant = 'primary' }: ShareButtonProps) => {
  const [busy, setBusy] = useState(false);
  const { error } = useNotification();
  if (!code || !getInitData()) return null;

  const handleShare = async () => {
    setBusy(true);
    const { info, refresh } = useFriendsStore.getState();
    // Адрес бота игра знает из ссылки-приглашения
    if (!info?.inviteUrl) await refresh();
    const bot = useFriendsStore.getState().info?.inviteUrl?.split('?')[0];
    setBusy(false);
    if (!bot) {
      error('Нет связи с ботом. Попробуйте чуть позже');
      return;
    }
    openTelegramLink(`https://t.me/share/url?url=${encodeURIComponent(`${bot}?start=e_${code}`)}&text=${encodeURIComponent(text)}`);
  };

  return <Button variant={variant} disabled={busy} onClick={() => void handleShare()}>{label}</Button>;
};
