import { useEffect, useRef, useState } from 'react';
import type { ContestAttempt, ContestInfo, ContestSettings, ContestTip } from '../../api/contestApi';
import { EQUIPMENT_SHOP } from '../../config/equipment';
import { useNotification } from '../../hooks/useNotification';
import { useContestStore } from '../../store/contestStore';
import { useGameStore } from '../../store/gameStore';
import { formatPressTime, LIMITS, MICRONS, START_SETTINGS } from '../../utils/rosin';
import { PRESS_MS, PressFigure } from '../Art/PressFigures';
import { Button, Card } from '../UI';
import { Slider } from '../UI/Slider';
import { Missing } from '../Workshop/parts';

const TIPS: Record<ContestTip, string> = {
  cold: 'Главная ошибка: плиты холодноваты.',
  hot: 'Главная ошибка: слишком горячо.',
  short: 'Главная ошибка: не хватило времени.',
  long: 'Главная ошибка: передержали.',
  weak: 'Главная ошибка: мало давления.',
  strong: 'Главная ошибка: давления многовато.',
  fine: 'Главная ошибка: мешок слишком мелкий.',
  coarse: 'Главная ошибка: мешок крупноват.',
};
/** Порция одна на всех и маленькая, поэтому хватает любого пресса */
const TONS = { min: 0.5, max: 6, step: 0.1 };

const describe = (a: ContestSettings) => `${a.temperature} °C, ${formatPressTime(a.seconds)}, ${a.tons.toLocaleString('ru-RU')} т, ${a.micron} мкм`;

const Attempts = ({ attempts, onRepeat }: { attempts: ContestAttempt[]; onRepeat: (settings: ContestSettings) => void }) => (
  <Card>
    <h2 className="font-semibold text-surface-800 dark:text-surface-100">Мои попытки</h2>
    <ol className="mt-2 space-y-2">
      {attempts.map((a, i) => ({ ...a, number: i + 1 })).sort((a, b) => b.quality - a.quality || a.number - b.number).map((a) => (
        <li key={a.number} className="flex items-center gap-2 text-xs text-surface-600 dark:text-surface-300 tabular-nums">
          <span className="flex-1">
            <span className="block text-sm font-bold text-surface-800 dark:text-surface-100">{a.quality.toLocaleString('ru-RU')}%</span>
            {a.number}-я: {describe(a)}
            {a.tip && <span className="block">{TIPS[a.tip]}</span>}
          </span>
          <Button size="sm" variant="outline" onClick={() => onRepeat(a)}>Взять</Button>
        </li>
      ))}
    </ol>
  </Card>
);

/** Турнирный отжим. Настройки уходят на сервер, и качество считает он */
export const ContestBench = ({ info }: { info: ContestInfo }) => {
  const inventory = useGameStore((s) => s.inventory);
  const send = useContestStore((s) => s.press);
  const { error } = useNotification();
  const [settings, setSettings] = useState<ContestSettings>(() => {
    const { temperature, seconds, tonsPerGram, micron } = START_SETTINGS[info.kind];
    const last = info.attempts.at(-1);
    return last ?? { temperature, seconds, micron, tons: Math.round(info.grams * tonsPerGram * 10) / 10 };
  });
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<ContestAttempt | null>(null);
  const topRef = useRef<HTMLDivElement>(null);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  const press = EQUIPMENT_SHOP.presses.filter((p) => inventory.some((i) => i.id === p.id && i.quantity > 0)).at(-1);
  if (!press) return <Missing category="presses" text="Для турнира нужен свой пресс. Подойдёт любой, первый продаётся с 5 уровня." />;

  const { temperature, seconds, tons, micron } = settings;
  const isRepeat = info.attempts.some((a) => a.temperature === temperature && a.seconds === seconds && a.tons === tons && a.micron === micron);
  const change = (values: Partial<ContestSettings>) => setSettings((old) => ({ ...old, ...values }));

  const start = async () => {
    setResult(null);
    setBusy(true);
    topRef.current?.scrollIntoView({ block: 'start' });
    const [ok] = await Promise.all([send({ temperature, seconds, tons, micron }), new Promise((done) => setTimeout(done, PRESS_MS))]);
    if (!mounted.current) return;
    setBusy(false);
    if (ok) setResult(useContestStore.getState().info?.attempts.at(-1) ?? null);
    else error('Нет связи с сервером. Повторите с теми же настройками, попытка не пропадёт');
  };

  return (
    <div ref={topRef} className="space-y-3 scroll-mt-4">
      <Card>
        <svg viewBox="-62 -62 124 124" className="w-full h-56" role="img" aria-label={press.name}>
          <PressFigure id={press.id} hot={busy} loaded={busy || !!result} closed={busy} flow={busy || result ? 0.5 : 0} screen={`${temperature}°`} />
        </svg>
        <p className="text-center text-sm font-semibold text-surface-800 dark:text-surface-100">Осталось попыток: {info.attemptsLeft}</p>
      </Card>

      {result && !busy && (
        <Card className="border-l-4 border-amber-400">
          <p role="status" className="font-bold text-surface-800 dark:text-surface-100 tabular-nums">Качество {result.quality.toLocaleString('ru-RU')}%</p>
          <p className="text-sm text-surface-700 dark:text-surface-200">{result.tip ? TIPS[result.tip] : 'Идеальный отжим!'}</p>
          {info.me && <p className="mt-1 text-sm text-surface-600 dark:text-surface-300">Ваше место: {info.me.place} из {info.players}</p>}
        </Card>
      )}

      {info.attemptsLeft > 0 ? (
        <Card>
          <div className="space-y-3">
            <Slider label="Температура" text={`${temperature} °C`} value={temperature} {...LIMITS.temperature} disabled={busy} onChange={(value) => change({ temperature: value })} />
            <Slider label="Время" text={formatPressTime(seconds)} value={seconds} {...LIMITS.seconds} disabled={busy} onChange={(value) => change({ seconds: value })} />
            <Slider label="Давление" text={`${tons.toLocaleString('ru-RU')} т`} value={tons} {...TONS} disabled={busy} onChange={(value) => change({ tons: value })} />
            <fieldset disabled={busy}>
              <legend className="text-sm text-surface-700 dark:text-surface-200">Мешок, мкм</legend>
              <div className="grid grid-cols-4 gap-2 mt-1">
                {MICRONS.map((m) => (
                  <button key={m} type="button" aria-pressed={micron === m} className={`chip !px-1 justify-center ${micron === m ? 'chip-active' : ''}`} onClick={() => change({ micron: m })}>{m}</button>
                ))}
              </div>
            </fieldset>
            <Button size="lg" className="w-full" disabled={busy || isRepeat} onClick={() => void start()}>{busy ? 'Отжимаем…' : 'Отжать'}</Button>
            <p className="text-center text-xs text-surface-500 dark:text-surface-400">
              {isRepeat && !busy ? 'Такие настройки уже были. Измените хотя бы одну.' : 'Сырьё, мешки и бумагу даёт турнир, ваши не тратятся.'}
            </p>
          </div>
        </Card>
      ) : (
        <Card><p className="text-sm text-surface-600 dark:text-surface-300">Попытки на этой неделе закончились. Новые появятся вместе с новым сырьём.</p></Card>
      )}

      {info.attempts.length > 0 && <Attempts attempts={info.attempts} onRepeat={({ temperature: t, seconds: s, tons: f, micron: m }) => { change({ temperature: t, seconds: s, tons: f, micron: m }); setResult(null); }} />}
    </div>
  );
};
