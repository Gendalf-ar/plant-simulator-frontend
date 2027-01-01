import { useEffect, useMemo, useState } from 'react';
import { findStrain } from '../../config/seeds/registry';
import { getDaysLeft } from '../../data/events';
import { findCulprit, getLabCase, getOpenCases, MAX_STARS } from '../../data/labCases';
import type { LabCase } from '../../data/labCases';
import { useGameStore } from '../../store/gameStore';
import { getFrame } from '../../utils/lab';
import type { LabRun } from '../../utils/lab';
import { describeFate, getCaseStars, runCase } from '../../utils/labCase';
import { findGrown } from '../../utils/knowledge';
import { Button, Card } from '../UI';
import { GrownLine } from './GrownLine';
import { LabChart } from './LabChart';
import { LabScene, ViewSwitch } from './LabScene';
import { PlantBadge } from './PlantBadge';
import { usePlayback } from './usePlayback';
import { Stars } from './Stars';

const TEXT = 'text-sm text-surface-700 dark:text-surface-200';
const MUTED = 'text-xs text-surface-500 dark:text-surface-400';
const TITLE = 'font-semibold text-surface-800 dark:text-surface-100';
const LINK = 'w-full py-2 text-sm text-surface-600 underline underline-offset-2 dark:text-surface-300';
const NAMES = ['Как было', 'Без этого'];

/** Вход в дело недели на главной странице лаборатории */
export const CaseCard = ({ onOpen }: { onOpen: (id: string) => void }) => {
  const task = getLabCase();
  const found = useGameStore((s) => s.labCases[task.id]);
  const days = getDaysLeft();
  return (
    <Card>
      <div className="flex items-baseline justify-between gap-3">
        <h2 className={TITLE}>Что пошло не так?</h2>
        <span className={MUTED}>{days === 1 ? 'последний день' : `ещё ${days} ${days < 5 ? 'дня' : 'дней'}`}</span>
      </div>
      <p className={`mt-1 ${TEXT}`}><b>{task.title}.</b> {task.story}</p>
      {found?.isSolved && <p className={`mt-2 flex items-center gap-2 ${TEXT}`}><Stars count={getCaseStars(found)} /> Причина найдена</p>}
      <Button className="mt-3 w-full" variant={found?.isSolved ? 'outline' : 'primary'} onClick={() => onOpen(task.id)}>{found?.isSolved ? 'Открыть дело' : 'Разобраться'}</Button>
    </Card>
  );
};

/** Все дела, которые уже были. Пропущенное можно раскрыть когда угодно */
export const CaseList = ({ onOpen }: { onOpen: (id: string) => void }) => {
  const labCases = useGameStore((s) => s.labCases);
  const open = getOpenCases();
  return (
    <Card>
      <div className="flex items-baseline justify-between gap-3">
        <h2 className={TITLE}>Что пошло не так?</h2>
        <span className={`tabular-nums ${MUTED}`}>{open.filter(({ id }) => labCases[id]?.isSolved).length} из {open.length}</span>
      </div>
      <p className={`mt-1 ${MUTED}`}>Растение не спасти, но по дневнику можно узнать, что его сгубило. Новое дело приходит по понедельникам.</p>
      <ul className="mt-1">
        {[...open].reverse().map((task) => {
          const found = labCases[task.id];
          return (
            <li key={task.id} className="border-b border-surface-100 last:border-0 dark:border-surface-700">
              <button type="button" onClick={() => onOpen(task.id)} className="flex w-full items-center gap-3 py-3 text-left">
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-bold text-surface-800 dark:text-surface-100">{task.title}</span>
                  <span className={`block ${MUTED}`}>{found?.isSolved ? task.rule : 'Причина пока не найдена'}</span>
                </span>
                {found?.isSolved && <Stars count={getCaseStars(found)} />}
                <span aria-hidden="true" className="text-surface-400">›</span>
              </button>
            </li>
          );
        })}
      </ul>
    </Card>
  );
};

interface LifeProps {
  runs: LabRun[];
  names?: string[];
  play: ReturnType<typeof usePlayback>;
  maxDay: number;
}

/** Жизнь одного или двух растений, которую можно остановить и отмотать */
const Life = ({ runs, names, play, maxDay }: LifeProps) => {
  const [isRoots, setIsRoots] = useState(false);
  const { day, isPlaying, isOver, jump, toggle, skip } = play;
  const frames = runs.map((run) => getFrame(run, day));
  return (
    <>
      <div className={`mt-3 ${runs.length === 1 ? 'mx-auto max-w-[12rem]' : ''}`}><LabScene isRoots={isRoots} frames={frames} hours={frames.map(({ plant }) => plant.photoperiod ?? 16)} /></div>
      <ViewSwitch isRoots={isRoots} onChange={setIsRoots} />
      <ul className="mt-2 grid gap-2" style={{ gridTemplateColumns: `repeat(${runs.length}, minmax(0, 1fr))` }}>
        {frames.map(({ plant }, i) => (
          <li key={i} className="flex flex-col items-center gap-1 text-center text-surface-700 dark:text-surface-200">
            {names && <><PlantBadge index={i} /><span className="text-xs font-semibold">{names[i]}</span></>}
            <span className={`tabular-nums ${MUTED}`}>{plant.health <= 0 ? 'Погибло' : `Здоровье ${Math.round(plant.health)}%`}</span>
            <span className={`tabular-nums ${MUTED}`}>{Math.round(plant.temperature)}°, влажность {Math.round(plant.humidity)}%, свет {plant.photoperiod ?? 16} ч</span>
          </li>
        ))}
      </ul>
      <div className={`mt-3 flex items-center justify-between tabular-nums ${TEXT}`}>
        <span>День {Math.floor(day)} из {Math.round(maxDay)}</span>
        {!isOver && <button type="button" className="py-1 text-xs underline underline-offset-2" onClick={skip}>Сразу к итогу</button>}
      </div>
      <input type="range" min={0} max={maxDay} step={maxDay / 480} value={day} aria-label="День" aria-valuetext={`День ${Math.floor(day)}`} onChange={(e) => jump(Number(e.target.value))} className="h-11 w-full accent-primary-600" />
      <Button size="sm" variant="outline" className="w-full" onClick={toggle}>{isPlaying ? 'Пауза' : isOver ? 'Посмотреть ещё раз' : 'Дальше'}</Button>
    </>
  );
};

interface TrialProps {
  task: LabCase;
  original: LabRun;
  index: number;
  onRetry: () => void;
  onBack: () => void;
}

/** Опыт: такая же жизнь, но без одной записи дневника */
const Trial = ({ task, original, index, onRetry, onBack }: TrialProps) => {
  const closeCase = useGameStore((s) => s.checkSuspect);
  const found = useGameStore((s) => s.labCases[task.id]);
  const isRight = index === findCulprit(task);
  const [grown] = useState(() => {
    const { labBook, labRescued, practice, labCases } = useGameStore.getState();
    const known = { labBook, labRescued, practice };
    return findGrown({ ...known, labCases }, { ...known, labCases: { ...labCases, [task.id]: { wrong: [], isSolved: isRight || !!labCases[task.id]?.isSolved } } });
  });
  const runs = useMemo(() => [original, runCase(task, index)], [task, original, index]);
  const maxDay = Math.max(...runs.map((run) => run.days));
  const play = usePlayback(maxDay, 0, true);
  const { isSeen } = play;
  useEffect(() => {
    if (isSeen) closeCase(task.id, index, isRight);
  }, [isSeen, closeCase, task.id, index, isRight]);

  const entry = task.diary[index];
  return (
    <div className="space-y-4">
      <Card>
        <h2 className={TITLE}>А если бы этого не было?</h2>
        <p className={`mt-1 ${TEXT}`}>День {entry.day}. {entry.text}</p>
        <Life runs={runs} names={NAMES} play={play} maxDay={maxDay} />
      </Card>
      {isSeen && (
        <Card>
          <div className="flex items-center justify-between gap-3">
            <h2 className={TITLE} aria-live="polite">{isRight ? 'Причина найдена!' : 'Дело не в этом'}</h2>
            {isRight && found && <Stars count={getCaseStars(found)} />}
          </div>
          <ul className="mt-2 space-y-2">
            {runs.map((run, i) => <li key={i} className={`flex gap-2 ${TEXT}`}><PlantBadge index={i} /><span className="min-w-0"><b>{NAMES[i]}.</b> {describeFate(run)}</span></li>)}
          </ul>
          <div className="mt-3 border-t border-surface-200 pt-3 dark:border-surface-700">
            <p className={TEXT}>{isRight ? task.answer : entry.alibi}</p>
            {isRight && <p className={`mt-2 ${TITLE}`}>{task.rule}</p>}
            {isRight && <GrownLine grown={grown} />}
          </div>
          <div className="mt-4 flex flex-col gap-2">
            {isRight ? <Button onClick={onBack}>Ко всем делам</Button> : <Button onClick={onRetry}>Искать дальше</Button>}
            <button type="button" className={LINK} onClick={isRight ? onRetry : onBack}>{isRight ? 'Вернуться к дневнику' : 'Ко всем делам'}</button>
          </div>
          <div className="mt-3"><LabChart runs={runs} maxDay={maxDay} day={play.day} onPick={play.jump} /></div>
        </Card>
      )}
    </div>
  );
};

/** Дело: рассказ хозяина, вся жизнь растения и дневник, в котором спрятана причина */
export const Case = ({ task, onBack }: { task: LabCase; onBack: () => void }) => {
  const found = useGameStore((s) => s.labCases[task.id]);
  const [suspect, setSuspect] = useState<number | null>(null);
  const original = useMemo(() => runCase(task), [task]);
  const maxDay = original.days;
  const play = usePlayback(maxDay);
  const show = (index: number | null) => {
    setSuspect(index);
    window.scrollTo(0, 0);
  };
  if (suspect !== null) return <Trial key={suspect} task={task} original={original} index={suspect} onRetry={() => show(null)} onBack={onBack} />;

  const culprit = findCulprit(task);
  const isSolved = !!found?.isSolved;
  const wrong = found?.wrong ?? [];
  return (
    <div className="space-y-4">
      <Card>
        <div className="flex items-center justify-between gap-3">
          <h2 className={TITLE}>{task.title}</h2>
          {found?.isSolved && <Stars count={getCaseStars(found)} />}
        </div>
        <p className={`mt-1 ${TEXT}`}>{task.story}</p>
        <p className={`mt-2 ${MUTED}`}>{findStrain(task.strainId)?.name}. {describeFate(original)}</p>
        <Life runs={[original]} play={play} maxDay={maxDay} />
        <div className="mt-4"><LabChart runs={[original]} maxDay={maxDay} day={play.day} onPick={play.jump} /></div>
      </Card>

      <Card>
        <h2 className={TITLE}>Дневник хозяина</h2>
        <p className={`mt-1 ${MUTED}`}>{isSolved ? 'Дело раскрыто. Опыты можно посмотреть ещё раз.' : `Виновата одна запись. Выберите её, и лаборатория вырастит такой же куст без этого. С первого раза – ${MAX_STARS} звезды.`}</p>
        <ol className="mt-2 space-y-3">
          {task.diary.map((entry, i) => {
            const isOut = wrong.includes(i) || (isSolved && i !== culprit);
            return (
              <li key={i} className={`rounded-xl p-3 ${isSolved && i === culprit ? 'bg-amber-50 dark:bg-surface-700' : 'bg-surface-100 dark:bg-surface-700'}`}>
                <button type="button" className={`py-1 text-xs font-bold tabular-nums underline underline-offset-2 ${TEXT}`} onClick={() => { play.jump(entry.day); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>День {entry.day}: посмотреть</button>
                <p className={TEXT}>{entry.text}</p>
                {isOut && <p className={`mt-1 ${MUTED}`}><b>Не причина.</b> {entry.alibi}</p>}
                {isSolved && i === culprit && <p className={`mt-1 ${TEXT}`}><b>Причина.</b> {task.answer}</p>}
                {(isSolved || !isOut) && <Button size="sm" variant="outline" className="mt-2 w-full" onClick={() => show(i)}>{isSolved ? 'Посмотреть опыт' : 'Проверить опытом'}</Button>}
              </li>
            );
          })}
        </ol>
        {wrong.length > 0 && !isSolved && <p className={`mt-3 rounded-xl bg-amber-50 p-3 dark:bg-surface-700 ${TEXT}`}><b>Подсказка.</b> {task.hint}</p>}
        {isSolved && <p className={`mt-3 ${TITLE}`}>{task.rule}</p>}
      </Card>
      <button type="button" className={LINK} onClick={onBack}>Ко всем делам</button>
    </div>
  );
};
