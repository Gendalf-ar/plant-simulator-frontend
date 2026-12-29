import { useEffect, useMemo, useState } from 'react';
import { findStrain } from '../../config/seeds/registry';
import { getDaysLeft, getWeek } from '../../data/events';
import { describeRun, findFactor } from '../../data/labText';
import { getLabStars, getLabWeek, MAX_STARS } from '../../data/labWeeks';
import type { LabWeek } from '../../data/labWeeks';
import { useGameStore } from '../../store/gameStore';
import type { LabValues } from '../../store/lab';
import { getFrame, getIdealSetup, runLab } from '../../utils/lab';
import type { LabFactor, LabSetup } from '../../utils/lab';
import { describeWeek, encodeWeek } from '../../utils/labShare';
import { Button, Card } from '../UI';
import { Slider } from '../UI/Slider';
import { LabChart } from './LabChart';
import { LabScene } from './LabScene';
import { PlantBadge } from './PlantBadge';
import { ShareButton } from './ShareButton';
import { usePlayback } from './usePlayback';

const TEXT = 'text-sm text-surface-700 dark:text-surface-200';
const MUTED = 'text-xs text-surface-500 dark:text-surface-400';
const TITLE = 'font-semibold text-surface-800 dark:text-surface-100';
const LINK = 'w-full py-2 text-sm text-surface-600 underline underline-offset-2 dark:text-surface-300';
const NAMES = ['Эта попытка', 'Ваш рекорд'];
/** После стольких попыток без трёх звёзд появляется подсказка */
const HINT_AFTER = 3;

const Stars = ({ count }: { count: number }) => (
  <span role="img" aria-label={`Звёзд: ${count} из ${MAX_STARS}`} className="text-lg leading-none tracking-wide text-amber-500">{'★'.repeat(count)}<span className="text-surface-300 dark:text-surface-600">{'★'.repeat(MAX_STARS - count)}</span></span>
);

/** Рекорд этой недели. Прошлая неделя уже не в счёт */
const useRecord = (week: number) => {
  const record = useGameStore((s) => s.labWeek);
  return record?.week === week ? record : null;
};

const formatDays = (days: number) => (days === 1 ? 'последний день' : `ещё ${days} ${days < 5 ? 'дня' : 'дней'}`);

/** Вход в опыт недели на главной странице лаборатории */
export const WeeklyCard = ({ onOpen }: { onOpen: () => void }) => {
  const week = getWeek();
  const record = useRecord(week);
  const task = getLabWeek(week);
  return (
    <Card>
      <div className="flex items-baseline justify-between gap-3">
        <h2 className={TITLE}>Опыт недели</h2>
        <span className={MUTED}>{formatDays(getDaysLeft())}</span>
      </div>
      <p className={`mt-1 ${TEXT}`}><b>{task.title}.</b> {task.story}</p>
      {!!record?.harvest && <p className={`mt-2 flex flex-wrap items-center gap-2 ${TEXT}`}><Stars count={getLabStars(record.harvest, task)} /> Ваш рекорд: {record.harvest}%</p>}
      <Button className="mt-3 w-full" onClick={onOpen}>{!record ? 'Попробовать' : record.harvest > 0 ? 'Улучшить рекорд' : 'Попробовать ещё раз'}</Button>
    </Card>
  );
};

interface AttemptProps {
  task: LabWeek;
  week: number;
  values: LabValues;
  onRetry: () => void;
  onBack: () => void;
}

/** Одна попытка: жизнь растения рядом с прежним рекордом и разбор */
const Attempt = ({ task, week, values, onRetry, onBack }: AttemptProps) => {
  const addLabTry = useGameStore((s) => s.addLabTry);
  const record = useRecord(week);
  // Сравниваем с тем рекордом, который был до этой попытки
  const [before] = useState(record);
  const [strain, base] = useMemo(() => {
    const found = findStrain(task.strainId)!;
    return [found, { ...getIdealSetup(found), ...task.trouble }];
  }, [task]);
  const runs = useMemo(() => [values, ...(before?.harvest ? [before.values] : [])].map((v) => runLab(strain, { ...base, ...v })), [values, before, strain, base]);
  const { harvest, lines } = runs[0];
  const maxDay = Math.max(...runs.map((run) => run.days));
  const { day, isPlaying, isOver, isSeen, jump, toggle, skip } = usePlayback(maxDay, 0, true);
  const frames = runs.map((run) => getFrame(run, day));
  useEffect(() => {
    if (isSeen) addLabTry(week, harvest, values);
  }, [isSeen, addLabTry, week, harvest, values]);

  const stars = getLabStars(harvest, task);
  const isRecord = harvest > (before?.harvest ?? 0);
  const best = Math.max(harvest, before?.harvest ?? 0);
  return (
    <div className="space-y-4">
      <Card>
        <div className={runs.length === 1 ? 'mx-auto max-w-[11rem]' : ''}><LabScene frames={frames} hours={frames.map(({ plant }) => plant.photoperiod ?? 16)} /></div>
        <ul className="mt-2 grid gap-2" style={{ gridTemplateColumns: `repeat(${runs.length}, minmax(0, 1fr))` }}>
          {frames.map(({ plant }, i) => (
            <li key={i} className="flex flex-col items-center gap-1 text-center text-surface-700 dark:text-surface-200">
              <PlantBadge index={i} />
              <span className="text-xs font-semibold">{NAMES[i]}</span>
              <span className="text-[11px] tabular-nums text-surface-500 dark:text-surface-400">{plant.health <= 0 ? 'Погибло' : `Здоровье ${Math.round(plant.health)}%`}</span>
            </li>
          ))}
        </ul>
        <div className={`mt-3 flex items-center justify-between tabular-nums ${TEXT}`}>
          <span>День {Math.floor(day)} из {Math.round(maxDay)}</span>
          {!isOver && <button type="button" className="py-1 text-xs underline underline-offset-2" onClick={skip}>Сразу к итогу</button>}
        </div>
        <input type="range" min={0} max={maxDay} step={maxDay / 480} value={day} aria-label="День" aria-valuetext={`День ${Math.floor(day)}`} onChange={(e) => jump(Number(e.target.value))} className="h-11 w-full accent-primary-600" />
        <Button size="sm" className="w-full" onClick={toggle}>{isPlaying ? 'Пауза' : isOver ? 'Посмотреть ещё раз' : 'Дальше'}</Button>
      </Card>

      {isSeen && (
        <Card>
          <div className="flex items-center justify-between gap-3">
            <h2 className={TITLE} aria-live="polite">{harvest === 0 ? 'Урожая нет' : stars === MAX_STARS ? 'Лучше почти невозможно!' : isRecord ? 'Новый рекорд!' : 'Рекорд пока прежний'}</h2>
            <Stars count={stars} />
          </div>
          <p className={`mt-2 ${TEXT}`}>{describeRun(runs[0])}</p>
          {lines.filter((line) => line.points <= -3).slice(0, 3).map((line) => <p key={line.key} className={MUTED}>{line.title}: {Math.round(line.points)}% качества</p>)}
          {stars < MAX_STARS && (record?.tries ?? 0) >= HINT_AFTER && <p className={`mt-3 rounded-xl bg-amber-50 p-3 dark:bg-surface-700 ${TEXT}`}><b>Подсказка.</b> {task.hint}</p>}
          <div className="mt-4 flex flex-col gap-2">
            {stars < MAX_STARS && <Button onClick={onRetry}>Попробовать иначе</Button>}
            {best > 0 && <ShareButton code={encodeWeek(week, best)} text={describeWeek(task, best)} label="Позвать друга" variant={stars < MAX_STARS ? 'outline' : 'primary'} />}
            {stars === MAX_STARS && <Button variant="outline" onClick={onRetry}>Ещё раз</Button>}
            <button type="button" className={LINK} onClick={onBack}>Ко всем опытам</button>
          </div>
          <div className="mt-3"><LabChart runs={runs} maxDay={maxDay} day={day} onPick={jump} /></div>
        </Card>
      )}
    </div>
  );
};

/** Опыт недели: одно условие испорчено, остальные надо подобрать. from – приглашение друга */
export const Weekly = ({ from, onBack }: { from: { week: number; harvest: number } | null; onBack: () => void }) => {
  // Неделя может смениться, пока игрок думает: эту он доведёт до конца
  const [week] = useState(getWeek);
  const task = getLabWeek(week);
  const record = useRecord(week);
  const [values, setValues] = useState<LabValues>(() => record?.harvest ? record.values : task.start);
  const [isRunning, setIsRunning] = useState(false);

  const show = (running: boolean) => {
    setIsRunning(running);
    window.scrollTo(0, 0);
  };
  if (isRunning) return <Attempt task={task} week={week} values={values} onRetry={() => show(false)} onBack={onBack} />;

  const strain = findStrain(task.strainId)!;
  const troubles = (Object.keys(task.trouble) as (keyof LabSetup)[]).filter((key) => key !== 'bloomHours');
  return (
    <div className="space-y-4">
      <Card>
        {from && <p className={`mb-2 ${TEXT}`}>{from.week !== week ? 'Опыт, который прислал друг, уже закончился. Вот новый.' : from.harvest > 0 ? `Друг вырастил ${from.harvest}% урожая. ${getLabStars(from.harvest, task) === MAX_STARS ? 'Сможете так же?' : 'Сможете лучше?'}` : 'Друг зовёт вас решить эту задачу.'}</p>}
        <h2 className={TITLE}>{task.title}</h2>
        <p className={`mt-1 ${TEXT}`}>{task.story}</p>
        <ul className="mt-3 space-y-1">
          <li className={`flex justify-between gap-3 ${TEXT}`}><span>Сорт</span><b>{strain.name}</b></li>
          {troubles.map((key) => <li key={key} className={`flex justify-between gap-3 ${TEXT}`}><span>{findFactor(key).label}</span><b className="text-right">🔒 {findFactor(key).format(task.trouble[key]!)}</b></li>)}
        </ul>
        {!!record?.harvest && <p className={`mt-3 flex flex-wrap items-center gap-2 ${TEXT}`}><Stars count={getLabStars(record.harvest, task)} /> Ваш рекорд: {record.harvest}%. Попыток: {record.tries}</p>}
      </Card>
      <Card>
        <h2 className={TITLE}>Что изменить</h2>
        <div className="mt-3 space-y-3">
          {(Object.keys(task.start) as LabFactor[]).map((key) => {
            const { label, format, min, max, step } = findFactor(key);
            const value = values[key]!;
            // «Когда подсохнет» решило бы задачу за игрока
            return <Slider key={key} label={label} text={format(value)} value={value} min={key === 'watering' ? 1 : min} max={max} step={step} onChange={(v) => setValues({ ...values, [key]: v })} />;
          })}
        </div>
        <p className={`mt-2 ${MUTED}`}>Остальное уже такое, какое любит этот сорт. Попыток сколько угодно.</p>
      </Card>
      <Button className="w-full" size="lg" onClick={() => show(true)}>Вырастить</Button>
      <button type="button" className={LINK} onClick={onBack}>Ко всем опытам</button>
    </div>
  );
};
