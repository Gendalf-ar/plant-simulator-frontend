import { useNow } from '../../hooks/useNow';
import { useGameStore } from '../../store/gameStore';
import { getGround, getStormIcon, isAnnounced, isStormOn, isThreat, STORMS } from '../../utils/storm';
import { getWeather } from '../../utils/weather';
import { Icon } from '../UI';

/** Значок погоды в верхней строке. Открывает окно с погодой и ценами */
export const WeatherButton = ({ onClick }: { onClick: () => void }) => {
  const weather = getWeather(useGameStore((s) => s.season), useGameStore((s) => s.day));
  const now = useNow(10_000);
  const storm = useGameStore((s) => s.storm);
  const report = useGameStore((s) => s.stormReport);
  const boxId = useGameStore((s) => s.selectedEquipment.boxId);
  const isNear = isAnnounced(storm, now) && isThreat(storm.kind, getGround(boxId));
  const isOn = isNear && isStormOn(storm, now);
  const icon = isOn ? getStormIcon(storm.kind) : weather.icon;
  const note = isOn ? `Идёт ${STORMS[storm.kind].name.toLowerCase()}. ` : isNear ? `Скоро ${STORMS[storm.kind].name.toLowerCase()}. ` : report ? 'Непогода прошла. ' : '';
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`${note}${weather.name}. Погода и цены по сезонам`}
      className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white shadow-card dark:bg-surface-800"
    >
      <Icon name={icon} size="lg" />
      {(isNear || report) && <span aria-hidden="true" className={`absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full text-[11px] font-bold text-white ring-2 ring-white dark:ring-surface-800 ${isNear ? 'bg-red-500' : 'bg-primary-500'}`}>!</span>}
    </button>
  );
};
