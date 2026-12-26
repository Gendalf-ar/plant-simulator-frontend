import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { BAG_COLORS, ICE, SIFTER, WASHER } from '../../config/equipment/extraction';
import { useNow } from '../../hooks/useNow';
import { useNotification } from '../../hooks/useNotification';
import { useGameStore } from '../../store/gameStore';
import { PREP } from '../../utils/extraction';
import type { PrepResult } from '../../utils/extraction';
import { describeBatch, getKind, isDry, MAX_BATCHES } from '../../utils/rosin';
import type { Micron, PrepKind } from '../../utils/rosin';
import { SifterFigure, WasherFigure } from '../Art/ExtractionFigures';
import { Button, Card } from '../UI';
import { Slider } from '../UI/Slider';
import { BatchSelect, Missing } from './parts';

const WORK_MS = 3000;
const MICRONS: Micron[] = [120, 75, 50, 25];

const TOOLS = {
  sifter: {
    tool: SIFTER, Figure: SifterFigure, chip: 'Сеялка', about: 'Сухие цветы → сифт', action: 'Просеять', working: 'Просеиваем…',
    missing: 'Сифт делают в сеялке для трихом. Она продаётся с 7 уровня.', perfect: 'Отлично: время подходит этому сорту.',
    empty: 'Нет сухих цветов. Соберите коноплю и повесьте её сушиться.',
  },
  washer: {
    tool: WASHER, Figure: WasherFigure, chip: 'Машинка', about: 'Цветы и лёд → бабл хэш или лайв хэш', action: 'Постирать со льдом', working: 'Стираем…',
    missing: 'Бабл хэш делают в машинке для стирки. Она продаётся с 9 уровня.', perfect: 'Отлично: время и набор мешков подходят этому сорту.',
    empty: 'Нет цветов для стирки. Соберите коноплю и высушите или заморозьте её.',
  },
} as const;
type ToolKey = keyof typeof TOOLS;

const READY: Record<PrepKind, string> = { sift: 'Сифт готов', hash: 'Бабл хэш готов', live: 'Лайв хэш готов' };

const ResultCard = ({ kind, result, onPress }: { kind: PrepKind; result: PrepResult; onPress: () => void }) => (
  <Card className="border-l-4 border-amber-400">
    <p role="status" className="font-bold text-surface-800 dark:text-surface-100">{READY[kind]}, +{result.exp} опыта</p>
    <ul className="mt-1 text-sm text-surface-700 dark:text-surface-200 tabular-nums">
      {result.parts.map((part) => (
        <li key={part.micron ?? 0} className="flex justify-between">
          <span>{part.micron ? `${part.micron} мкм` : 'Сифт'}: {part.grams.toLocaleString('ru-RU')} г</span><span>качество {part.quality}%</span>
        </li>
      ))}
    </ul>
    {result.tips.length > 0
      ? <ul className="mt-2 space-y-1 text-sm text-surface-700 dark:text-surface-200">{result.tips.map((tip) => <li key={tip}>{tip}</li>)}</ul>
      : <p className="mt-2 text-sm font-medium text-primary-700 dark:text-primary-300">{TOOLS[kind === 'sift' ? 'sifter' : 'washer'].perfect}</p>}
    {kind !== 'sift'
      ? <p className="mt-2 text-xs text-surface-500 dark:text-surface-400">Хэш мокрый: высохнет за {PREP[kind].dryingMinutes} мин, потом его можно отжать.</p>
      : <Button size="sm" className="w-full mt-3" onClick={onPress}>К прессу</Button>}
  </Card>
);

/** Сеялка и машинка для стирки: сухие цветы превращаются в сифт или бабл хэш */
export const SeparatorBench = ({ batchId, onBatch, onPress }: { batchId: string | null; onBatch: (id: string) => void; onPress: (batchId: string | null) => void }) => {
  const { batches, inventory, prepNotes, prepareBatch } = useGameStore();
  const { error } = useNotification();
  const now = useNow();
  const count = (id: string) => inventory.find((i) => i.id === id)?.quantity ?? 0;
  const chosen = batches.find((b) => b.id === batchId);
  const [toolKey, setToolKey] = useState<ToolKey>(chosen?.kind === 'frozen' || (count(WASHER.id) && !count(SIFTER.id)) ? 'washer' : 'sifter');
  const [grams, setGrams] = useState(1000);
  const [minutes, setMinutes] = useState<Record<PrepKind, number>>({ sift: 5, hash: 12, live: 8 });
  const [working, setWorking] = useState(false);
  const [result, setResult] = useState<{ kind: PrepKind; strainId: string; data: PrepResult } | null>(null);
  const figureRef = useRef<HTMLDivElement>(null);

  const { tool, Figure, about, action, working: workingText, missing, empty } = TOOLS[toolKey];
  const washing = toolKey === 'washer';
  const flowers = batches.filter((b) => (getKind(b) === 'flower' || (washing && b.kind === 'frozen')) && isDry(b, now));
  const batch = flowers.find((b) => b.id === batchId) ?? flowers[0];
  // Что получится, решает сырьё: из замороженных цветов выходит лайв хэш
  const kind: PrepKind = !washing ? 'sift' : batch?.kind === 'frozen' ? 'live' : 'hash';
  const max = batch ? Math.min(PREP[kind].maxLoad, batch.grams) : 0;
  const min = Math.min(PREP[kind].minLoad, max);
  const load = Math.min(max, Math.max(min, grams));
  const note = batch && prepNotes.find((n) => n.strainId === batch.strainId && n.kind === kind);
  const bags = MICRONS.filter((m) => count(`wash-bag-${m}`));

  useEffect(() => {
    if (!working || !batch) return;
    const timer = setTimeout(() => {
      // Как и на прессе, сырьё тратится только в конце
      const data = prepareBatch(kind, { batchId: batch.id, load, minutes: minutes[kind] });
      if (data) setResult({ kind, strainId: batch.strainId, data });
      else error('Не получилось: проверьте место на складе, лёд и мешки');
      setWorking(false);
    }, WORK_MS);
    return () => clearTimeout(timer);
    // Пока машина работает, настройки заблокированы
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [working]);

  const start = () => {
    setResult(null);
    setWorking(true);
    figureRef.current?.scrollIntoView({ block: 'start' });
  };

  const problem = batches.length + (washing ? 4 : 1) > MAX_BATCHES
    ? 'Склад почти полон: продайте или отожмите часть сырья'
    : washing && !bags.length ? 'Нужен хотя бы один мешок для стирки'
      : washing && !count(ICE.id) ? 'Закончился лёд' : null;

  return (
    <div ref={figureRef} className="space-y-3 scroll-mt-4">
      <Card>
        <div className="chip-row mb-2">
          {(['sifter', 'washer'] as const).map((k) => (
            <button key={k} type="button" disabled={working} aria-pressed={k === toolKey} className={`chip ${k === toolKey ? 'chip-active' : ''}`} onClick={() => { setToolKey(k); setResult(null); }}>
              {TOOLS[k].chip}
            </button>
          ))}
        </div>
        <svg viewBox="-62 -56 124 118" className="w-full h-56" role="img" aria-label={tool.name}><Figure on={working} /></svg>
        <p className="text-center font-semibold text-surface-800 dark:text-surface-100">{tool.name}</p>
        <p className="text-center text-xs text-surface-500 dark:text-surface-400">{about}</p>
      </Card>

      {!count(tool.id) ? <Missing category="extraction" text={missing} /> : (
        <>
          {result && !working && <ResultCard kind={result.kind} result={result.data} onPress={() => onPress(batches.find((b) => b.kind === result.kind && b.strainId === result.strainId)?.id ?? null)} />}
          {!batch ? (
            <Card><p className="text-sm text-surface-600 dark:text-surface-300">{empty}</p></Card>
          ) : (
            <Card>
              <div className="space-y-3">
                <BatchSelect batches={flowers} describe={washing ? describeBatch : undefined} value={batch.id} disabled={working} onChange={(id) => { onBatch(id); setResult(null); }} />
                {note && (
                  <div className="flex items-center gap-2 rounded-xl bg-surface-50 dark:bg-surface-700 p-3 text-xs text-surface-600 dark:text-surface-200">
                    <p className="flex-1">Журнал: лучшее время сорта {note.minutes} мин</p>
                    <Button size="sm" variant="outline" disabled={working} onClick={() => setMinutes({ ...minutes, [kind]: note.minutes })}>Повторить</Button>
                  </div>
                )}
                <Slider label="Порция" text={`${load.toLocaleString('ru-RU')} г`} value={load} min={min} max={max} step={1} disabled={working} onChange={setGrams} />
                <Slider label="Время" text={`${minutes[kind]} мин`} value={minutes[kind]} {...PREP[kind].minutes} disabled={working} onChange={(value) => setMinutes({ ...minutes, [kind]: value })} />
                {washing && (
                  <div>
                    <p className="text-sm text-surface-700 dark:text-surface-200">Мешки, мкм</p>
                    <ul className="grid grid-cols-4 gap-2 mt-1 text-center text-sm">
                      {MICRONS.map((m) => (
                        <li key={m} className={`rounded-xl border-2 py-1.5 font-bold text-surface-800 dark:text-surface-100 ${bags.includes(m) ? '' : 'opacity-60 border-dashed'}`} style={{ borderColor: BAG_COLORS[m] }}>
                          {m}<span className="block text-[11px] font-normal">{bags.includes(m) ? 'есть' : 'нет'}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                <Button size="lg" className="w-full" disabled={working || problem !== null} onClick={start}>{working ? workingText : action}</Button>
                {(problem || washing) && (
                  <p className="text-center text-xs text-surface-500 dark:text-surface-400">
                    {problem ? <>{problem}. <Link to="/shop?category=extraction" className="underline">В магазин</Link></> : `Уйдёт одно ведёрко льда. Осталось: ${count(ICE.id)}. Мешки не тратятся.`}
                  </p>
                )}
              </div>
            </Card>
          )}
        </>
      )}
    </div>
  );
};
