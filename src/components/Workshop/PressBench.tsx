import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { EQUIPMENT_SHOP } from '../../config/equipment';
import { useNow } from '../../hooks/useNow';
import { useNotification } from '../../hooks/useNotification';
import { useGameStore } from '../../store/gameStore';
import { calculatePress, canPress, describeBatch, formatPressTime, getKind, getPressLoad, getRosinFlow, isFree, LIMITS, MAX_JARS, MICRONS, ROSIN_NAMES, START_SETTINGS } from '../../utils/rosin';
import type { PressResult, PressSettings, RawKind } from '../../utils/rosin';
import { PRESS_MS, PressFigure } from '../Art/PressFigures';
import { ScentText } from '../Scent/ScentText';
import { Button, Card } from '../UI';
import { Slider } from '../UI/Slider';
import { BatchSelect, Missing } from './parts';

const HEAT_MS = 1200;

const toStep = (tons: number) => Math.max(LIMITS.tons.min, Math.round(tons / LIMITS.tons.step) / 10);

const ResultCard = ({ kind, strainId, result }: { kind: RawKind; strainId: string; result: PressResult }) => (
  <Card className="border-l-4 border-amber-400">
    <p role="status" className="font-bold text-surface-800 dark:text-surface-100 tabular-nums">{ROSIN_NAMES[kind]}: {result.grams.toLocaleString('ru-RU')} г, качество {result.quality}%</p>
    <p className="text-sm text-surface-600 dark:text-surface-300 tabular-nums">
      Выход {result.yieldPercent.toLocaleString('ru-RU')}%, цена {result.coins} монет, +{result.exp} опыта. Плиты были нагреты до {result.plateTemperature} °C.
    </p>
    {result.scent !== undefined && <p className="text-sm text-surface-600 dark:text-surface-300">Запах: <ScentText strainId={strainId} strength={result.scent} />. Холоднее плиты – сильнее запах.</p>}
    {result.tips.length > 0
      ? <ul className="mt-2 space-y-1 text-sm text-surface-700 dark:text-surface-200">{result.tips.map((tip) => <li key={tip}>{tip}</li>)}</ul>
      : <p className="mt-2 text-sm font-medium text-primary-700 dark:text-primary-300">Отличный отжим: настройки подходят этому сорту.</p>}
    {result.isBest && <p className="mt-2 text-xs text-surface-500 dark:text-surface-400">Это лучший отжим сорта. Настройки записаны в журнал.</p>}
  </Card>
);

/** Пресс: игрок выбирает сырьё и настройки, а журнал помнит лучшие */
export const PressBench = ({ batchId, onBatch }: { batchId: string | null; onBatch: (id: string) => void }) => {
  const { batches, inventory, pressNotes, rosin, pressBatch } = useGameStore();
  const { error } = useNotification();
  const now = useNow();
  const owned = EQUIPMENT_SHOP.presses.filter((p) => inventory.some((i) => i.id === p.id && i.quantity > 0));
  const [pressId, setPressId] = useState<string | null>(null);
  /** Что игрок выбрал сам, отдельно для каждого вида сырья */
  const [chosen, setChosen] = useState<Partial<Record<RawKind, Partial<PressSettings>>>>({});
  const [grams, setGrams] = useState(10);
  const [phase, setPhase] = useState<'idle' | 'heat' | 'press'>('idle');
  /** Сколько розина течёт из-под плит на картинке */
  const [flow, setFlow] = useState(0);
  const figureRef = useRef<HTMLDivElement>(null);
  const [result, setResult] = useState<{ kind: RawKind; strainId: string; data: PressResult } | null>(null);

  const press = owned.find((p) => p.id === pressId) ?? owned[owned.length - 1];
  const dry = batches.filter((b) => canPress(b) && isFree(b, now));
  const batch = dry.find((b) => b.id === batchId) ?? dry[0];
  const count = (id: string) => inventory.find((i) => i.id === id)?.quantity ?? 0;

  const portion = batch && press ? getPressLoad(press, batch) : { min: 0, max: 0, step: 1 };
  const load = Math.min(portion.max, Math.max(portion.min, grams));
  const kind = batch ? getKind(batch) : 'flower';
  const initial = START_SETTINGS[kind];
  const settings: PressSettings = {
    temperature: initial.temperature, seconds: initial.seconds, micron: initial.micron, tons: toStep(load * initial.tonsPerGram), ...chosen[kind],
  };
  const tons = Math.min(press?.maxTons ?? Infinity, settings.tons);
  const busy = phase !== 'idle';

  useEffect(() => {
    if (phase === 'idle' || !batch || !press) return;
    const timer = setTimeout(() => {
      if (phase === 'heat') {
        setFlow(getRosinFlow(press, calculatePress(batch, load, { ...settings, tons }, settings.temperature).grams));
        return setPhase('press');
      }
      // Отжим засчитывается в конце: если уйти со страницы раньше, сырьё останется целым
      const done = pressBatch({ ...settings, tons, load, batchId: batch.id, pressId: press.id });
      if (done) setResult({ kind, strainId: batch.strainId, data: done });
      else {
        setFlow(0);
        error('Отжать не получилось: проверьте мешки и бумагу');
      }
      setPhase('idle');
    }, phase === 'heat' ? HEAT_MS : PRESS_MS);
    return () => clearTimeout(timer);
    // Пока пресс работает, настройки заблокированы, поэтому следим только за его шагом
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  if (!press) return <Missing category="presses" text="Для розина нужен пресс. Первый, Extraction Point NEO, продаётся с 5 уровня." />;

  const change = (values: Partial<PressSettings>) => setChosen((old) => ({ ...old, [kind]: { ...old[kind], ...values } }));
  const note = batch && pressNotes.find((n) => n.strainId === batch.strainId && getKind(n) === kind);
  const applyNote = () => {
    if (!note) return;
    const newLoad = Math.min(portion.max, Math.max(portion.min, note.load));
    setGrams(newLoad);
    // Для порции другого размера давление меняем так же
    const scaled = toStep(note.tons * (newLoad / note.load));
    change({ temperature: note.temperature, seconds: note.seconds, micron: note.micron, tons: Math.min(press.maxTons, scaled) });
  };

  const start = () => {
    setResult(null);
    setFlow(0);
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
              <button key={p.id} type="button" disabled={busy} className={`chip ${p.id === press.id ? 'chip-active' : ''}`} onClick={() => { setPressId(p.id); setFlow(0); }}>
                {p.name.replace('Extraction Point ', '')}
              </button>
            ))}
          </div>
        )}
        <svg viewBox="-62 -62 124 124" className="w-full h-64" role="img" aria-label={press.name}>
          <PressFigure id={press.id} hot={busy} loaded={busy || flow > 0} closed={phase === 'press'} flow={flow} screen={`${settings.temperature}°`} />
        </svg>
        <p className="text-center font-semibold text-surface-800 dark:text-surface-100">{press.name}</p>
        <p className="text-center text-xs text-surface-500 dark:text-surface-400">{press.maxTons} т, плиты {press.plates}</p>
      </Card>

      {result && !busy && <ResultCard kind={result.kind} strainId={result.strainId} result={result.data} />}

      {!batch ? (
        <Card><p className="text-sm text-surface-600 dark:text-surface-300">Нет готового сырья. Высушите цветы или сделайте из них сифт и бабл хэш.</p></Card>
      ) : (
        <Card>
          <div className="space-y-3">
            <BatchSelect batches={dry} describe={describeBatch} value={batch.id} disabled={busy} onChange={(id) => { onBatch(id); setResult(null); }} />
            {!note && kind !== 'flower' && (
              <p className="rounded-xl bg-surface-50 dark:bg-surface-700 p-3 text-xs text-surface-600 dark:text-surface-200">
                Сифт и хэш нежнее цветов, поэтому настройки уже мягче. Точные для сорта подберите пробами.
              </p>
            )}
            {note && (
              <div className="flex items-center gap-2 rounded-xl bg-surface-50 dark:bg-surface-700 p-3 text-xs text-surface-600 dark:text-surface-200">
                <p className="flex-1 tabular-nums">
                  Журнал: {note.temperature} °C, {formatPressTime(note.seconds)}, {note.tons.toLocaleString('ru-RU')} т на {note.load.toLocaleString('ru-RU')} г, {note.micron} мкм. Качество {note.quality}%, выход {note.yieldPercent.toLocaleString('ru-RU')}%
                </p>
                <Button size="sm" variant="outline" disabled={busy} onClick={applyNote}>Повторить</Button>
              </div>
            )}
            <Slider label="Порция" text={`${load.toLocaleString('ru-RU')} г`} value={load} {...portion} disabled={busy} onChange={setGrams} />
            <Slider label="Температура" text={`${settings.temperature} °C`} value={settings.temperature} {...LIMITS.temperature} disabled={busy} onChange={(temperature) => change({ temperature })} />
            <Slider label="Время" text={formatPressTime(settings.seconds)} value={settings.seconds} {...LIMITS.seconds} disabled={busy} onChange={(seconds) => change({ seconds })} />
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
              {problem ? <>{problem}. <Link to={rosin.length >= MAX_JARS ? '/workshop?tab=rosin' : '/shop?category=pressSupplies'} className="underline">{rosin.length >= MAX_JARS ? 'К розину' : 'В магазин'}</Link></> : `Уйдёт один мешок и лист бумаги. Бумаги осталось: ${paper}`}
            </p>
          </div>
        </Card>
      )}
    </div>
  );
};
