import { useEffect, useMemo, useRef, useState } from 'react';
import type { SeedStrain } from '../../config/seeds/types';
import { describeRun, describeStage, findFactor, PLANT_NAMES } from '../../data/labText';
import type { Lesson } from '../../data/labText';
import { useGameStore } from '../../store/gameStore';
import { findWinners, getFrame, runLab } from '../../utils/lab';
import type { LabEvent, LabFactor, LabSetup } from '../../utils/lab';
import { describeShared, encodePlan } from '../../utils/labShare';
import { applyToGarden } from '../../utils/labToGarden';
import { Button, Card } from '../UI';
import { LabChart } from './LabChart';
import { LabScene } from './LabScene';
import { PlantBadge } from './PlantBadge';
import { ShareButton } from './ShareButton';
import { usePlayback } from './usePlayback';

export interface ExperimentPlan {
  strain: SeedStrain;
  base: LabSetup;
  factor: LabFactor;
  values: number[];
  lesson?: Lesson;
}

const TEXT = 'text-sm text-surface-700 dark:text-surface-200';
const TITLE = 'font-semibold text-surface-800 dark:text-surface-100';
const SPEEDS = [1, 3];

interface ExperimentProps {
  plan: ExperimentPlan;
  onBack: () => void;
  /** Те же условия, но их можно поменять */
  onChange: () => void;
  onNext?: () => void;
  /** Опыт прислал другой игрок */
  isShared?: boolean;
}

/** Опыт: догадка, жизнь растений за полминуты и разбор */
export const Experiment = ({ plan, onBack, onChange, onNext, isShared = false }: ExperimentProps) => {
  const { strain, base, factor, values, lesson } = plan;
  const { finishLesson, addLabNote } = useGameStore();
  const [guess, setGuess] = useState<number | null>(null);
  const [isStarted, setIsStarted] = useState(false);
  const [applied, setApplied] = useState<string | null>(null);
  const info = findFactor(factor);

  const runs = useMemo(() => values.map((value) => runLab(strain, { ...base, [factor]: value })), [strain, base, factor, values]);
  const winners = useMemo(() => findWinners(runs), [runs]);
  const maxDay = Math.max(...runs.map((run) => run.days));
  const { day, isPlaying, isOver, isSeen, speed, setSpeed, jump, toggle, skip } = usePlayback(maxDay);
  const frames = runs.map((run) => getFrame(run, day));
  const isRight = guess === null ? null : winners.includes(guess);

  const isNoted = useRef(false);
  useEffect(() => {
    if (!isSeen || isNoted.current) return;
    isNoted.current = true;
    if (lesson) finishLesson(lesson.id);
    addLabNote({ strainId: strain.id, factor, values, isRight, results: runs.map(({ outcome, harvest, days }) => ({ outcome, harvest, days: Math.round(days) })) });
  }, [isSeen, lesson, finishLesson, addLabNote, strain.id, factor, values, isRight, runs]);

  const troubles = runs.flatMap((run, plant) => run.events.filter((e) => e.kind !== 'stage').map((e): LabEvent & { plant: number } => ({ ...e, plant }))).sort((a, b) => a.day - b.day);
  const happened = troubles.filter((e) => e.day <= day).reverse();
  const last = happened[0];

  const start = (choice: number | null) => {
    setGuess(choice);
    setIsStarted(true);
    toggle();
  };

  return (
    <div className="space-y-4">
      <Card>
        {isShared && <p className={TEXT}>Этот опыт прислали вам. Угадайте итог, а потом попробуйте свои условия.</p>}
        {lesson && <p className={TEXT}>{lesson.story}</p>}
        <h2 className={`${TITLE} ${lesson || isShared ? 'mt-2' : ''}`}>{lesson?.question ?? info.question}</h2>
        <p className="mt-1 text-xs text-surface-500 dark:text-surface-400">{strain.name}. Отличается только одно: {info.label.toLowerCase()}. Всё остальное одинаково.</p>
        <div className="mt-3"><LabScene frames={frames} hours={runs.map(({ setup }, i) => (strain.floweringType === 'photoperiod' && frames[i].plant.photoperiod) || setup.hours)} /></div>
        <ul className="mt-2 grid gap-2" style={{ gridTemplateColumns: `repeat(${runs.length}, minmax(0, 1fr))` }}>
          {frames.map(({ plant }, i) => (
            <li key={i} className="flex flex-col items-center gap-1 text-center text-surface-700 dark:text-surface-200">
              <PlantBadge index={i} />
              <span className="text-xs font-semibold">{info.format(values[i])}</span>
              {isStarted && <span className="text-[11px] leading-tight text-surface-500 dark:text-surface-400">{plant.health <= 0 ? 'Погибло' : runs[i].outcome === 'ripe' && day >= runs[i].days ? 'Урожай собран' : describeStage(plant.stage, plant.variety)}</span>}
            </li>
          ))}
        </ul>

        {!isStarted ? (
          <div className="mt-4">
            <p className={TEXT}>Сначала угадайте. Какое растение даст лучший урожай?</p>
            <div className="mt-2 grid gap-2" style={{ gridTemplateColumns: `repeat(${runs.length}, minmax(0, 1fr))` }}>
              {runs.map((_, i) => <Button key={i} size="sm" ariaLabel={`Растение ${PLANT_NAMES[i]}, ${info.format(values[i])}`} onClick={() => start(i)}>{PLANT_NAMES[i]}</Button>)}
            </div>
            <button type="button" className="mt-2 w-full py-2 text-sm text-surface-600 underline underline-offset-2 dark:text-surface-300" onClick={() => start(null)}>Не знаю, покажите</button>
          </div>
        ) : (
          <div className="mt-3">
            <div className="flex items-center justify-between text-sm tabular-nums text-surface-700 dark:text-surface-200">
              <span>День {Math.floor(day)} из {Math.round(maxDay)}</span>
              {!isOver && <button type="button" className="py-1 text-xs underline underline-offset-2" onClick={skip}>Сразу к итогу</button>}
            </div>
            <input type="range" min={0} max={maxDay} step={maxDay / 480} value={day} aria-label="День опыта" aria-valuetext={`День ${Math.floor(day)}`} onChange={(e) => jump(Number(e.target.value))} className="h-11 w-full accent-primary-600" />
            <div className="flex items-center gap-2">
              <Button size="sm" className="flex-1" onClick={toggle}>{isPlaying ? 'Пауза' : isOver ? 'Посмотреть ещё раз' : 'Дальше'}</Button>
              {SPEEDS.map((s) => <button key={s} type="button" aria-pressed={speed === s} aria-label={`Скорость ×${s}`} className={`chip ${speed === s ? 'chip-active' : ''}`} onClick={() => setSpeed(s)}>×{s}</button>)}
            </div>
            <p className={`mt-2 min-h-[2.5rem] ${TEXT}`}>{last ? <><b>{PLANT_NAMES[last.plant]}, день {Math.max(1, Math.round(last.day))}.</b> {last.text}</> : 'Пока все растут одинаково хорошо.'}</p>
          </div>
        )}
      </Card>

      {isSeen && (
        <>
          <Card>
            <h2 className={TITLE} aria-live="polite">{isRight === null ? 'Вот что вышло' : isRight ? 'Вы угадали!' : 'Вышло иначе, чем вы думали'}</h2>
            <ul className="mt-2 space-y-3">
              {runs.map((run, i) => (
                <li key={i} className="flex gap-2">
                  <PlantBadge index={i} />
                  <div className={`min-w-0 ${TEXT}`}>
                    <p><b>{info.format(values[i])}</b>{winners.includes(i) && <span className="ml-1.5 rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-900">Лучший</span>}</p>
                    <p>{describeRun(run)}</p>
                    {run.lines.filter((line) => line.points <= -3).slice(0, 2).map((line) => <p key={line.key} className="text-xs text-surface-500 dark:text-surface-400">{line.title}: {Math.round(line.points)}% качества</p>)}
                  </div>
                </li>
              ))}
            </ul>
            {winners.length === 0 && <p className={`mt-3 ${TEXT}`}>Урожая нет ни у кого. Попробуйте значения помягче.</p>}
            {winners.length === runs.length && <p className={`mt-3 ${TEXT}`}>Разницы почти нет: в этих пределах растению всё равно.</p>}
            {lesson && (
              <div className="mt-3 border-t border-surface-200 pt-3 dark:border-surface-700">
                <p className={TEXT}>{lesson.answer}</p>
                <p className={`mt-2 ${TITLE}`}>{lesson.rule}</p>
              </div>
            )}
            <div className="mt-4 flex flex-col gap-2">
              {onNext && <Button onClick={onNext}>Следующий урок</Button>}
              {!lesson && <ShareButton code={encodePlan(plan)} text={describeShared(plan, Math.max(...runs.map((run) => run.harvest)))} />}
              <Button variant="outline" onClick={onChange}>Поменять условия</Button>
              {winners.length > 0 && !applied && <Button variant="outline" onClick={() => setApplied(applyToGarden(factor, values[winners[0]]))}>Как у {PLANT_NAMES[winners[0]]} – в мой сад</Button>}
              {applied && <p className={`rounded-xl bg-primary-100 p-3 text-primary-900 dark:bg-primary-900/50 dark:text-primary-100 text-sm`} role="status">{applied}</p>}
              <button type="button" className="py-2 text-sm text-surface-600 underline underline-offset-2 dark:text-surface-300" onClick={onBack}>Ко всем опытам</button>
            </div>
          </Card>

          <Card>
            <h2 className={`mb-2 ${TITLE}`}>По дням</h2>
            <LabChart runs={runs} maxDay={maxDay} day={day} onPick={jump} />
            <h3 className={`mt-4 text-sm ${TITLE}`}>Что случилось</h3>
            <ul className="mt-1">
              {troubles.map((event) => (
                <li key={`${event.plant}-${event.text}`}>
                  <button type="button" onClick={() => jump(event.day)} className={`flex w-full items-center gap-2 border-b border-surface-100 py-2 text-left last:border-0 dark:border-surface-700 ${TEXT}`}>
                    <PlantBadge index={event.plant} />
                    <span className="min-w-0 flex-1">{event.text}</span>
                    <span className="shrink-0 text-xs tabular-nums text-surface-500 dark:text-surface-400">день {Math.max(1, Math.round(event.day))}</span>
                  </button>
                </li>
              ))}
            </ul>
          </Card>
        </>
      )}
    </div>
  );
};
