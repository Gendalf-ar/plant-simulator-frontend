import { useState } from 'react';
import { getInitData, openTelegramLink } from '../../api/http';
import { useNotification } from '../../hooks/useNotification';
import { useFriendsStore } from '../../store/friendsStore';
import { describeShared, encodePlan } from '../../utils/labShare';
import { Button } from '../UI';
import type { ExperimentPlan } from './Experiment';

/** Отправляет опыт в чат Telegram. Друг откроет по ссылке те же растения */
export const ShareButton = ({ plan, best }: { plan: ExperimentPlan; best: number }) => {
  const [busy, setBusy] = useState(false);
  const { error } = useNotification();
  const code = encodePlan(plan);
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
    openTelegramLink(`https://t.me/share/url?url=${encodeURIComponent(`${bot}?start=e_${code}`)}&text=${encodeURIComponent(describeShared(plan, best))}`);
  };

  return <Button disabled={busy} onClick={() => void handleShare()}>Отправить другу</Button>;
};
