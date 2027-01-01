import { useNotification } from '../../hooks/useNotification';
import { useNow } from '../../hooks/useNow';
import { useGameStore } from '../../store/gameStore';
import { getMixLife } from '../../store/soil';
import type { SoilMix } from '../../store/soil';
import { formatCoins } from '../../utils/formatCoins';
import { formatLiters } from '../../utils/soil';
import { planCompost, settleCompost } from '../../utils/soilLife';
import { Button, Icon } from '../UI';

/** Кнопки, которые кормят смесь компостом. Нет компоста – нет и кнопок */
export const FeedMix = ({ mix }: { mix: SoilMix }) => {
  const now = useNow(30_000);
  const { compost, profile, feedMix } = useGameStore();
  const { success, error } = useNotification();
  const { ready } = settleCompost(compost, now);
  const soil = { liters: mix.liters, life: getMixLife(mix) };
  const plain = planCompost(soil, ready, false);
  const rich = planCompost(soil, ready, true);
  if (!plain || !rich) return null;
  const feed = (withMicrobes: boolean, life: number) => () => {
    if (feedMix(mix.id, withMicrobes)) success(`«${mix.name}»: плодородие ${Math.round(life)}%`);
    else error('Не получилось');
  };
  return (
    <div className="mt-2 grid gap-2">
      <Button size="sm" variant="secondary" onClick={feed(false, plain.life)}>Компост {formatLiters(plain.liters)}: станет {Math.round(plain.life)}%</Button>
      <Button size="sm" variant="secondary" disabled={profile.coins < rich.price} onClick={feed(true, rich.life)}>
        С микробами {formatLiters(rich.liters)}: {Math.round(rich.life)}% за <Icon name="common.coins" size="sm" /> {formatCoins(rich.price)}
      </Button>
    </div>
  );
};
