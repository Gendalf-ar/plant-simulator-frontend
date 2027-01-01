import { useEffect, useState } from 'react';
import { findStrain } from '../../config/seeds/registry';
import { useGameStore } from '../../store/gameStore';
import { getNow } from '../../utils/clock';
import { describeSprout } from '../../utils/sproutText';
import { getDone, TRAY_PLACES, TRAY_SLOTS, TRAY_WATER } from '../../utils/sprouting';
import { SeedPacket } from '../Art/SeedPacket';
import { TrayFigure } from '../Art/TrayFigure';
import { Card } from '../UI';

const MUTED = 'text-xs text-surface-500 dark:text-surface-400';

/** Время идёт и без нажатий: корешок растёт на глазах */
const useTicking = (isOn: boolean) => {
  const [now, setNow] = useState(getNow);
  useEffect(() => {
    if (!isOn) return;
    const timer = setInterval(() => setNow(getNow()), 1000);
    return () => clearInterval(timer);
  }, [isOn]);
  return now;
};

interface ChoiceProps<T extends string> { label: string; options: { id: T; label: string; note?: string }[]; value: T; onChange: (value: T) => void }

const Choice = <T extends string>({ label, options, value, onChange }: ChoiceProps<T>) => (
  <fieldset className="mt-3 min-w-0">
    <legend className="mb-1.5 text-sm font-bold">{label}</legend>
    <div className="flex gap-1.5">
      {options.map((option) => (
        <button key={option.id} type="button" aria-pressed={value === option.id} onClick={() => onChange(option.id)} className={`chip min-w-0 flex-1 flex-col justify-center !px-1.5 text-center leading-tight ${value === option.id ? 'chip-active' : ''}`}>
          {option.label}{option.note && <span className="text-[11px] font-normal opacity-80">{option.note}</span>}
        </button>
      ))}
    </div>
  </fieldset>
);

/** Блюдце с влажной салфеткой: семена просыпаются, пока в саду нет места */
export const SproutTray = () => {
  const { tray, inventory, soakSeed, setTray } = useGameStore();
  const [isChoosing, setIsChoosing] = useState(false);
  const now = Math.max(useTicking(tray.seeds.length > 0), tray.at);
  const seeds = tray.seeds.map((seed) => ({ ...seed, done: getDone(seed, findStrain(seed.strainId), tray, now) }));
  const packets = inventory.filter((i) => i.type === 'seed' && i.quantity > 0 && findStrain(i.id));
  const isFull = seeds.length >= TRAY_SLOTS;

  const handleSoak = (strainId: string) => {
    soakSeed(strainId);
    if (seeds.length + 1 >= TRAY_SLOTS) setIsChoosing(false);
  };

  return (
    <Card className="text-surface-800 dark:text-surface-100">
      <h2 className="flex justify-between gap-2 font-semibold">Проращивание <span className="text-sm font-normal text-surface-500 dark:text-surface-400">{seeds.length} из {TRAY_SLOTS}</span></h2>
      <p className={`mt-1 ${MUTED}`}>Семя можно разбудить заранее, пока в саду нет места. С готовым корешком оно сразу станет ростком.</p>
      <div className="mt-2"><TrayFigure seeds={seeds} water={tray.water} /></div>

      {seeds.length > 0 && (
        <ul className="mt-2 space-y-2">
          {seeds.map(({ id, strainId, done }) => {
            const strain = findStrain(strainId);
            return strain && (
              <li key={id}>
                <div className="flex justify-between gap-2 text-sm"><b className="min-w-0 break-words">{strain.name}</b><span className="tabular-nums">{Math.floor(done * 100)}%</span></div>
                <div className="meter mt-1 h-2 w-full"><div className="bg-primary-600 transition-all" style={{ width: `${done * 100}%` }} /></div>
                <p className={`mt-0.5 ${MUTED}`}>{describeSprout(done, strain, tray)}</p>
              </li>
            );
          })}
        </ul>
      )}

      <Choice label="Салфетка" options={TRAY_WATER} value={tray.water} onChange={(water) => setTray({ water })} />
      <Choice label="Где стоит блюдце" options={TRAY_PLACES.map(({ id, label, temperature }) => ({ id, label, note: `${temperature} °C` }))} value={tray.place} onChange={(place) => setTray({ place })} />
      <p className={`mt-2 ${MUTED}`}>Каждому сорту нужно своё тепло. Меняйте условия и смотрите, как меняется скорость.</p>

      {!isFull && (packets.length === 0
        ? <p className="mt-3 text-sm">Семян в запасе нет. Они продаются в магазине.</p>
        : <button type="button" aria-expanded={isChoosing} onClick={() => setIsChoosing(!isChoosing)} className="btn mt-3 w-full rounded-2xl px-4 py-2.5 text-sm">{isChoosing ? 'Готово' : 'Положить семя'}</button>)}
      {isChoosing && !isFull && (
        <ul className="mt-2 max-h-72 divide-y divide-surface-200 overflow-y-auto dark:divide-surface-700">
          {packets.map(({ id, quantity }) => (
            <li key={id}>
              <button type="button" onClick={() => handleSoak(id)} className="flex w-full items-center gap-3 py-2 text-left">
                <SeedPacket strainId={id} className="h-10 w-10 shrink-0" />
                <span className="min-w-0 flex-1 break-words text-sm font-medium">{findStrain(id)?.name}</span>
                <span className={MUTED}>{quantity} шт.</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
};
