import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { BAG_COLORS, ICE, SIFTER, WASHER } from '../../config/equipment/extraction';
import { useNow } from '../../hooks/useNow';
import { useNotification } from '../../hooks/useNotification';
import { useGameStore } from '../../store/gameStore';
import { PREP, PREP_LOAD_MIN } from '../../utils/extraction';
import type { PrepResult } from '../../utils/extraction';
import { getKind, isDry, MAX_BATCHES } from '../../utils/rosin';
import type { Micron, PrepKind } from '../../utils/rosin';
import { SifterFigure, WasherFigure } from '../Art/ExtractionFigures';
import { Button, Card } from '../UI';
import { BatchSelect, Missing, Slider } from './parts';

const WORK_MS = 3000;
const MICRONS: Micron[] = [120, 75, 50, 25];

const VIEWS = {
  sift: {
    tool: SIFTER, Figure: SifterFigure, chip: 'Сеялка', action: 'Просеять', working: 'Просеиваем…',
    missing: 'Сифт делают в сеялке для трихом. Она продаётся с 7 уровня.', perfect: 'Отлично: время подходит этому сорту.',
  },
  hash: {
    tool: WASHER, Figure: WasherFigure, chip: 'Машинка', action: 'Постирать со льдом', working: 'Стираем…',
    missing: 'Бабл хэш делают в машинке для стирки. Она продаётся с 9 уровня.', perfect: 'Отлично: время и набор мешков подходят этому сорту.',
  },
} as const;

const ResultCard = ({ kind, result, onPress }: { kind: PrepKind; result: PrepResult; onPress: () => void }) => (
  <Card className="border-l-4 border-amber-400">
    <p role="status" className="font-bold text-surface-800 dark:text-surface-100">{kind === 'sift' ? 'Сифт готов' : 'Бабл хэш готов'}, +{result.exp} опыта</p>
    <ul className="mt-1 text-sm text-surface-700 dark:text-surface-200 tabular-nums">
      {result.parts.map((part) => (
        <li key={part.micron ?? 0} className="flex justify-between">
          <span>{part.micron ? `${part.micron} мкм` : 'Сифт'}: {part.grams.toLocaleString('ru-RU')} г</span><span>качество {part.quality}%</span>
        </li>
      ))}
    </ul>
    {result.tips.length > 0
      ? <ul className="mt-2 space-y-1 text-sm text-surface-700 dark:text-surface-200">{result.tips.map((tip) => <li key={tip}>{tip}</li>)}</ul>
      : <p className="mt-2 text-sm font-medium text-primary-700 dark:text-primary-300">{VIEWS[kind].perfect}</p>}
    {kind === 'hash'
      ? <p className="mt-2 text-xs text-surface-500 dark:text-surface-400">Хэш мокрый: высохнет за {PREP.hash.dryingMinutes} мин, потом его можно отжать.</p>
      : <Button size="sm" className="w-full mt-3" onClick={onPress}>К прессу</Button>}
  </Card>
);

/** Сеялка и машинка для стирки: сухие цветы превращаются в сифт или бабл хэш */
export const SeparatorBench = ({ batchId, onBatch, onPress }: { batchId: string | null; onBatch: (id: string) => void; onPress: (batchId: string | null) => void }) => {
  const { batches, inventory, prepNotes, prepareBatch } = useGameStore();
  const { error } = useNotification();
  const now = useNow();
  const count = (id: string) => inventory.find((i) => i.id === id)?.quantity ?? 0;
  const [kind, setKind] = useState<PrepKind>(count(WASHER.id) && !count(SIFTER.id) ? 'hash' : 'sift');
  const [grams, setGrams] = useState(100);
  const [minutes, setMinutes] = useState({ sift: 5, hash: 12 });
  const [working, setWorking] = useState(false);
  const [result, setResult] = useState<{ kind: PrepKind; strainId: string; data: PrepResult } | null>(null);
  const figureRef = useRef<HTMLDivElement>(null);

  const { tool, Figure, action, working: workingText, missing } = VIEWS[kind];
  const flowers = batches.filter((b) => getKind(b) === 'flower' && isDry(b, now));
  const batch = flowers.find((b) => b.id === batchId) ?? flowers[0];
  const max = batch ? Math.min(tool.loadGrams, batch.grams) : 0;
  const min = Math.min(PREP_LOAD_MIN, max);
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

  const problem = batches.length + (kind === 'hash' ? 4 : 1) > MAX_BATCHES
    ? 'Склад почти полон: продайте или отожмите часть сырья'
    : kind === 'hash' && !bags.length ? 'Нужен хотя бы один мешок для стирки'
      : kind === 'hash' && !count(ICE.id) ? 'Закончился лёд' : null;

  return (
    <div ref={figureRef} className="space-y-3 scroll-mt-4">
      <Card>
        <div className="chip-row mb-2">
          {(['sift', 'hash'] as const).map((k) => (
            <button key={k} type="button" disabled={working} aria-pressed={k === kind} className={`chip ${k === kind ? 'chip-active' : ''}`} onClick={() => { setKind(k); setResult(null); }}>
              {VIEWS[k].chip}
            </button>
          ))}
        </div>
        <svg viewBox="-62 -56 124 118" className="w-full h-56" role="img" aria-label={tool.name}><Figure on={working} /></svg>
        <p className="text-center font-semibold text-surface-800 dark:text-surface-100">{tool.name}</p>
        <p className="text-center text-xs text-surface-500 dark:text-surface-400">{kind === 'sift' ? 'Сухие цветы → сифт' : 'Сухие цветы и лёд → бабл хэш'}</p>
      </Card>

      {!count(tool.id) ? <Missing text={missing} /> : (
        <>
          {result && !working && <ResultCard kind={result.kind} result={result.data} onPress={() => onPress(batches.find((b) => b.kind === result.kind && b.strainId === result.strainId)?.id ?? null)} />}
          {!batch ? (
            <Card><p className="text-sm text-surface-600 dark:text-surface-300">Нет сухих цветов. Соберите коноплю и повесьте её сушиться.</p></Card>
          ) : (
            <Card>
              <div className="space-y-3">
                <BatchSelect batches={flowers} value={batch.id} disabled={working} onChange={(id) => { onBatch(id); setResult(null); }} />
                {note && (
                  <div className="flex items-center gap-2 rounded-xl bg-surface-50 dark:bg-surface-700 p-3 text-xs text-surface-600 dark:text-surface-200">
                    <p className="flex-1">Журнал: лучшее время сорта {note.minutes} мин</p>
                    <Button size="sm" variant="outline" disabled={working} onClick={() => setMinutes({ ...minutes, [kind]: note.minutes })}>Повторить</Button>
                  </div>
                )}
                <Slider label="Порция" text={`${load.toLocaleString('ru-RU')} г`} value={load} min={min} max={max} step={1} disabled={working} onChange={setGrams} />
                <Slider label="Время" text={`${minutes[kind]} мин`} value={minutes[kind]} {...PREP[kind].minutes} disabled={working} onChange={(value) => setMinutes({ ...minutes, [kind]: value })} />
                {kind === 'hash' && (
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
                {(problem || kind === 'hash') && (
                  <p className="text-center text-xs text-surface-500 dark:text-surface-400">
                    {problem ? <>{problem}. <Link to="/shop" className="underline">В магазин</Link></> : `Уйдёт одно ведёрко льда. Осталось: ${count(ICE.id)}. Мешки не тратятся.`}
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
