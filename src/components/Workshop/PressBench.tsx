import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { EQUIPMENT_SHOP } from '../../config/equipment';
import { useNow } from '../../hooks/useNow';
import { useNotification } from '../../hooks/useNotification';
import { useGameStore } from '../../store/gameStore';
import { isDry, LIMITS, MAX_JARS } from '../../utils/rosin';
import type { PressResult, PressSettings } from '../../utils/rosin';
import { PressFigure } from '../Art/PressFigures';
import { Button, Card } from '../UI';
import { getStrainName } from '../../utils/rosin';

const HEAT_MS = 1200;
const PRESS_MS = 2600;
const MICRONS: PressSettings['micron'][] = [25, 50, 75, 120];

const formatTime = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

interface SliderProps {
  label: string;
  value: number;
  text: string;
  min: number;
  max: number;
  step: number;
  disabled: boolean;
  onChange: (value: number) => void;
}

const Slider = ({ label, text, onChange, ...input }: SliderProps) => (
  <label className="block text-sm text-surface-700 dark:text-surface-200">
    <span className="flex justify-between"><span>{label}</span><span className="font-bold tabular-nums">{text}</span></span>
    <input type="range" className="w-full h-8 accent-primary-600" aria-valuetext={text} {...input} onChange={(e) => onChange(Number(e.target.value))} />
  </label>
);

const ResultCard = ({ result }: { result: PressResult }) => (
  <Card className="border-l-4 border-amber-400">
    <p role="status" className="font-bold text-surface-800 dark:text-surface-100 tabular-nums">Розин: {result.grams.toLocaleString('ru-RU')} г, качество {result.quality}%</p>
    <p className="text-sm text-surface-600 dark:text-surface-300 tabular-nums">
      Выход {result.yieldPercent.toLocaleString('ru-RU')}%, цена {result.coins} монет, +{result.exp} опыта. Плиты были нагреты до {result.plateTemperature} °C.
    </p>
    {result.tips.length > 0
      ? <ul className="mt-2 space-y-1 text-sm text-surface-700 dark:text-surface-200">{result.tips.map((tip) => <li key={tip}>{tip}</li>)}</ul>
      : <p className="mt-2 text-sm font-medium text-primary-700 dark:text-primary-300">Отличный отжим: настройки подходят этому сорту.</p>}
    {result.isBest && <p className="mt-2 text-xs text-surface-500 dark:text-surface-400">Это лучший отжим сорта. Настройки записаны в журнал.</p>}
  </Card>
);

const Missing = ({ text }: { text: string }) => (
  <Card className="text-center">
    <p className="text-sm text-surface-600 dark:text-surface-300">{text}</p>
    <Link to="/shop" className="btn text-sm px-4 py-2.5 rounded-2xl mt-3">В магазин</Link>
  </Card>
);

/** Пресс: игрок выбирает сырьё и настройки, а журнал помнит лучшие */
export const PressBench = ({ batchId, onBatch }: { batchId: string | null; onBatch: (id: string) => void }) => {
  const { batches, inventory, pressNotes, rosin, pressBatch } = useGameStore();
  const { error } = useNotification();
  const now = useNow();
  const owned = EQUIPMENT_SHOP.presses.filter((p) => inventory.some((i) => i.id === p.id && i.quantity > 0));
  const [pressId, setPressId] = useState<string | null>(null);
  const [settings, setSettings] = useState<PressSettings>({ temperature: 90, seconds: 90, tons: 2, micron: 75 });
  const [grams, setGrams] = useState(10);
  const [phase, setPhase] = useState<'idle' | 'heat' | 'press'>('idle');
  const figureRef = useRef<HTMLDivElement>(null);
  const [result, setResult] = useState<PressResult | null>(null);

  const press = owned.find((p) => p.id === pressId) ?? owned[owned.length - 1];
  const dry = batches.filter((b) => isDry(b, now));
  const batch = dry.find((b) => b.id === batchId) ?? dry[0];
  const count = (id: string) => inventory.find((i) => i.id === id)?.quantity ?? 0;

  const maxLoad = batch && press ? Math.min(press.loadGrams, batch.grams) : 0;
  const minLoad = Math.min(LIMITS.grams.min, maxLoad);
  const load = Math.min(maxLoad, Math.max(minLoad, grams));
  const tons = press ? Math.min(press.maxTons, settings.tons) : settings.tons;
  const busy = phase !== 'idle';

  useEffect(() => {
    if (phase === 'idle' || !batch || !press) return;
    const timer = setTimeout(() => {
      if (phase === 'heat') return setPhase('press');
      // Отжим засчитывается в конце: если уйти со страницы раньше, сырьё останется целым
      const done = pressBatch({ ...settings, tons, load, batchId: batch.id, pressId: press.id });
      if (done) setResult(done);
      else error('Отжать не получилось: проверьте мешки и бумагу');
      setPhase('idle');
    }, phase === 'heat' ? HEAT_MS : PRESS_MS);
    return () => clearTimeout(timer);
    // Пока пресс работает, настройки заблокированы, поэтому следим только за его шагом
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  if (!press) return <Missing text="Для розина нужен пресс. Первый, Extraction Point NEO, продаётся с 5 уровня." />;

  const change = (values: Partial<PressSettings>) => setSettings((old) => ({ ...old, ...values }));
  const note = batch && pressNotes.find((n) => n.strainId === batch.strainId);
  const applyNote = () => {
    if (!note) return;
    const newLoad = Math.min(maxLoad, note.load);
    setGrams(newLoad);
    // Для порции другого размера давление меняем так же
    const scaled = Math.round((note.tons * (newLoad / note.load)) / LIMITS.tons.step) * LIMITS.tons.step;
    change({ temperature: note.temperature, seconds: note.seconds, micron: note.micron, tons: Math.min(press.maxTons, Math.max(LIMITS.tons.min, scaled)) });
  };

  const start = () => {
    setResult(null);
    setPhase('heat');
    // Кнопка внизу, а пресс наверху: показываем игроку сам отжим
    figureRef.current?.scrollIntoView({ block: 'start' });
  };

  const bags = count(`press-bag-${settings.micron}`);
  const paper = count('press-paper');
  const problem = rosin.length >= MAX_JARS
    ? 'Полка с розином заполнена, продайте часть банок'
    : bags < 1 ? `Нет мешков ${settings.micron} мкм` : paper < 1 ? 'Нет бумаги для пресса' : null;

  return (
    <div ref={figureRef} className="space-y-3 scroll-mt-4">
      <Card>
        {owned.length > 1 && (
          <div className="chip-row mb-2">
            {owned.map((p) => (
              <button key={p.id} type="button" disabled={busy} className={`chip ${p.id === press.id ? 'chip-active' : ''}`} onClick={() => setPressId(p.id)}>
                {p.name.replace('Extraction Point ', '')}
              </button>
            ))}
          </div>
        )}
        <svg viewBox="-62 -62 124 124" className="w-full h-64" role="img" aria-label={press.name}>
          <PressFigure id={press.id} hot={busy} closed={phase === 'press' ? 1 : 0} screen={`${settings.temperature}°`} />
        </svg>
        <p className="text-center font-semibold text-surface-800 dark:text-surface-100">{press.name}</p>
        <p className="text-center text-xs text-surface-500 dark:text-surface-400">{press.maxTons} т, плиты {press.plates}</p>
      </Card>

      {result && !busy && <ResultCard result={result} />}

      {!batch ? (
        <Card><p className="text-sm text-surface-600 dark:text-surface-300">Нет сухих цветов. Соберите коноплю и повесьте её сушиться.</p></Card>
      ) : (
        <Card>
          <div className="space-y-3">
            <label className="block text-sm font-medium text-surface-700 dark:text-surface-200">
              Сырьё
              <select className="field" value={batch.id} disabled={busy} onChange={(e) => { onBatch(e.target.value); setResult(null); }}>
                {dry.map((b) => <option key={b.id} value={b.id}>{getStrainName(b.strainId)}: {b.grams} г, {b.quality}%</option>)}
              </select>
            </label>
            {note && (
              <div className="flex items-center gap-2 rounded-xl bg-surface-50 dark:bg-surface-700 p-3 text-xs text-surface-600 dark:text-surface-200">
                <p className="flex-1 tabular-nums">
                  Журнал: {note.temperature} °C, {formatTime(note.seconds)}, {note.tons.toLocaleString('ru-RU')} т на {note.load} г, {note.micron} мкм. Качество {note.quality}%, выход {note.yieldPercent.toLocaleString('ru-RU')}%
                </p>
                <Button size="sm" variant="outline" disabled={busy} onClick={applyNote}>Повторить</Button>
              </div>
            )}
            <Slider label="Порция" text={`${load} г`} value={load} min={minLoad} max={maxLoad} step={1} disabled={busy} onChange={setGrams} />
            <Slider label="Температура" text={`${settings.temperature} °C`} value={settings.temperature} {...LIMITS.temperature} disabled={busy} onChange={(temperature) => change({ temperature })} />
            <Slider label="Время" text={formatTime(settings.seconds)} value={settings.seconds} {...LIMITS.seconds} disabled={busy} onChange={(seconds) => change({ seconds })} />
            <Slider label="Давление" text={`${tons.toLocaleString('ru-RU')} т`} value={tons} {...LIMITS.tons} max={press.maxTons} disabled={busy} onChange={(value) => change({ tons: value })} />
            <fieldset disabled={busy}>
              <legend className="text-sm text-surface-700 dark:text-surface-200">Мешок, мкм</legend>
              <div className="grid grid-cols-4 gap-2 mt-1">
                {MICRONS.map((micron) => (
                  <button
                    key={micron}
                    type="button"
                    aria-pressed={settings.micron === micron}
                    className={`chip !px-1 justify-center flex-col ${settings.micron === micron ? 'chip-active' : ''}`}
                    onClick={() => change({ micron })}
                  >
                    <span className="block">{micron}</span>
                    <span className="block text-[11px] font-normal">{count(`press-bag-${micron}`)} шт.</span>
                  </button>
                ))}
              </div>
            </fieldset>
            <Button size="lg" className="w-full" disabled={busy || problem !== null} onClick={start}>
              {phase === 'heat' ? 'Плиты греются…' : phase === 'press' ? 'Отжимаем…' : 'Отжать'}
            </Button>
            <p className="text-center text-xs text-surface-500 dark:text-surface-400">
              {problem ? <>{problem}. <Link to={rosin.length >= MAX_JARS ? '/workshop?tab=rosin' : '/shop'} className="underline">{rosin.length >= MAX_JARS ? 'К розину' : 'В магазин'}</Link></> : `Уйдёт один мешок и лист бумаги. Бумаги осталось: ${paper}`}
            </p>
          </div>
        </Card>
      )}
    </div>
  );
};
