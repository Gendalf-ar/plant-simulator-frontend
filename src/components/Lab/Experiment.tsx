import { useEffect, useMemo, useRef, useState } from 'react';
import type { SeedStrain } from '../../config/seeds/types';
import { CARE_QUESTION, CARE_STAGE_NAMES, findWeakSpots } from '../../data/labCare';
import { BUSH_QUESTION, GRAFT_QUESTION, describeBush, describeTrial, explainBush } from '../../data/labBush';
import type { LabBush } from '../../data/labBush';
import { describeRun, describeStage, findFactor, PLANT_NAMES } from '../../data/labText';
import type { Lesson } from '../../data/labText';
import { useGameStore } from '../../store/gameStore';
import { findScentWinners, findWinners, getFrame, runCare, runLab } from '../../utils/lab';
import type { CarePlan, LabEvent, LabFactor, LabSetup } from '../../utils/lab';
import { describeShared, encodeCare, encodePlan } from '../../utils/labShare';
import { getBookStatus, readBook, studyNote } from '../../utils/labStudy';
import { applyToGarden } from '../../utils/labToGarden';
import { Button, Card } from '../UI';
import { CareTable } from './CareTable';
import { LabChart } from './LabChart';
import { LabScene, ViewSwitch } from './LabScene';
import { PlantBadge } from './PlantBadge';
import { ShareButton } from './ShareButton';
import { findGrown } from '../../utils/knowledge';
import { describeStrength } from '../../utils/scent';
import { StudyCard } from './StudyCard';
import { usePlayback } from './usePlayback';

export interface ExperimentPlan {
  strain: SeedStrain;
  base: LabSetup;
  factor: LabFactor;
  values: number[];
  /** Уход по этапам, свой у каждого растения. Тогда factor и values не нужны */
  plans?: CarePlan[];
  /** Кусты с разным характером в одинаковых условиях. Тогда factor и values не нужны */
  bushes?: LabBush[];
  /** Кусты отличаются корнями: сорт привит */
  isGraft?: boolean;
  /** Сравнить запах, а не урожай */
  isScent?: boolean;
  lesson?: Lesson;
}

const TEXT = 'text-sm text-surface-700 dark:text-surface-200';
const TITLE = 'font-semibold text-surface-800 dark:text-surface-100';
const SPEEDS = [1, 3];

/** Что станет с растением по сравнению с лучшим */
type Fate = 'same' | 'less' | 'none';
const FATES: Record<Fate, string> = { same: 'Не хуже', less: 'Меньше', none: 'Без урожая' };

interface ExperimentProps {
  plan: ExperimentPlan;
  onBack: () => void;
  /** Те же условия, но их можно поменять */
  onChange: () => void;
  onNext?: () => void;
  /** Свои подписи к планам. С ними это разбор урожая: угадывать нечего */
  labels?: string[];
  /** Опыт прислал другой игрок */
  isShared?: boolean;
}

/** Опыт: догадка, жизнь растений за полминуты и разбор */
export const Experiment = ({ plan, onBack, onChange, onNext, labels: ownLabels, isShared = false }: ExperimentProps) => {
  const { strain, base, factor, values, plans, bushes, lesson } = plan;
  const { finishLesson, addLabNote } = useGameStore();
  // Книга и журнал до этого опыта: с ними сравниваем, что нового он показал
  const [past] = useState(() => {
    const game = useGameStore.getState();
    return { book: readBook(game), notes: game.labNotes, labRescued: game.labRescued, practice: game.practice, labCases: game.labCases };
  });
  const [guess, setGuess] = useState<number | null>(null);
  /** Прогноз для остальных растений. Делать его не обязательно */
  const [fates, setFates] = useState<Record<number, Fate>>({});
  const [isStarted, setIsStarted] = useState(false);
  const canSmell = !!strain.aroma && !lesson && !ownLabels && !bushes;
  const [isScent, setIsScent] = useState(canSmell && !!plan.isScent);
  const [isRoots, setIsRoots] = useState(false);
  const [applied, setApplied] = useState<string | null>(null);
  const info = findFactor(factor);
  const labels = ownLabels ?? (bushes ? bushes.map((b) => b.name) : plans ? plans.map((_, i) => `План ${PLANT_NAMES[i]}`) : values.map(info.format));

  const runs = useMemo(() => (bushes ? bushes.map((b) => runLab(strain, base, [], undefined, b.nature)) : plans ? plans.map((care) => runCare(strain, care)) : values.map((value) => runLab(strain, { ...base, [factor]: value }))), [strain, base, factor, values, plans, bushes]);
  const winners = useMemo(() => (isScent ? findScentWinners(runs) : bushes ? findWinners(runs, 0, 1.01) : findWinners(runs)), [bushes, runs, isScent]);
  const maxDay = Math.max(...runs.map((run) => run.days));
  const { day, isPlaying, isOver, isSeen, speed, setSpeed, jump, toggle, skip } = usePlayback(maxDay);
  const frames = runs.map((run) => getFrame(run, day));
  const weakSpots = useMemo(() => (isSeen && plans ? plans.map((care) => findWeakSpots(strain, care)) : null), [isSeen, plans, strain]);
  const traits = useMemo(() => (isSeen && bushes ? bushes.map(({ nature }) => (nature ? explainBush(strain, base, nature) : [])) : null), [isSeen, bushes, strain, base]);
  const isRight = guess === null ? null : winners.includes(guess);

  const note = useMemo(() => ({ strainId: strain.id, factor, values: plans ? [] : values, ...(plans && { care: encodeCare(strain, plans) }), ...(bushes && { bushes, setup: base }), isRight, ...(isScent && { isScent: true as const }), results: runs.map(({ outcome, harvest, days, scent }) => ({ outcome, harvest, days: Math.round(days), ...(scent !== undefined && { scent }) })) }), [strain, base, factor, values, plans, bushes, isRight, isScent, runs]);
  const study = useMemo(() => studyNote(past.book, past.notes, note), [past, note]);
  const getFate = (i: number): Fate => (winners.includes(i) ? 'same' : runs[i].outcome === 'ripe' ? 'less' : 'none');

  const isNoted = useRef(false);
  useEffect(() => {
    if (!isSeen || isNoted.current) return;
    isNoted.current = true;
    if (lesson) finishLesson(lesson.id);
    addLabNote(note, study.book);
  }, [isSeen, lesson, finishLesson, addLabNote, note, study]);

  const troubles = runs.flatMap((run, plant) => run.events.filter((e) => e.kind !== 'stage').map((e): LabEvent & { plant: number } => ({ ...e, plant }))).sort((a, b) => a.day - b.day);
  const happened = troubles.filter((e) => e.day <= day).reverse();
  const last = happened[0];

  const start = (choice: number | null) => {
    setGuess(choice);
    if (choice === null) setFates({});
    setIsStarted(true);
    toggle();
  };

  return (
    <div className="space-y-4">
      <Card>
        {isShared && <p className={TEXT}>Этот опыт прислали вам. Угадайте итог, а потом попробуйте свои условия.</p>}
        {lesson && <p className={TEXT}>{lesson.story}</p>}
        <h2 className={`${TITLE} ${lesson || isShared ? 'mt-2' : ''}`}>{lesson?.question ?? (ownLabels ? 'Что было бы без ошибки' : bushes ? (plan.isGraft ? GRAFT_QUESTION : BUSH_QUESTION) : plans ? CARE_QUESTION : info.question)}</h2>
        <p className="mt-1 text-xs text-surface-500 dark:text-surface-400">{strain.name}. {ownLabels ? 'Лаборатория строже сада: сильная ошибка здесь губит растение.' : bushes ? `${plan.isGraft ? 'Отличаются только корни' : 'Отличается только характер'}. Условия: ${describeTrial(strain, base)}.` : plans ? 'Отличается уход, всё остальное одинаково.' : `Отличается только одно: ${info.label.toLowerCase()}. Всё остальное одинаково.`}</p>
        <div className="mt-3"><LabScene isRoots={isRoots} frames={frames} hours={runs.map(({ setup }, i) => (strain.floweringType === 'photoperiod' && frames[i].plant.photoperiod) || setup.hours)} /></div>
        {isStarted && <ViewSwitch isRoots={isRoots} onChange={setIsRoots} />}
        <ul className="mt-2 grid gap-2" style={{ gridTemplateColumns: `repeat(${runs.length}, minmax(0, 1fr))` }}>
          {frames.map(({ plant }, i) => (
            <li key={i} className="flex flex-col items-center gap-1 text-center text-surface-700 dark:text-surface-200">
              <PlantBadge index={i} />
              <span className="w-full break-words text-xs font-semibold">{labels[i]}</span>
              {bushes && !plan.isGraft && !isStarted && <span className="text-[11px] leading-tight text-surface-500 dark:text-surface-400">{describeBush(bushes[i])}</span>}
              {isStarted && <span className="text-[11px] leading-tight text-surface-500 dark:text-surface-400">{plant.health <= 0 ? 'Погибло' : runs[i].outcome === 'ripe' && day >= runs[i].days ? 'Урожай собран' : describeStage(plant.stage, plant.variety)}</span>}
            </li>
          ))}
        </ul>

        {plans && <div className="mt-4"><CareTable plans={plans} /></div>}

        {!isStarted && ownLabels ? <Button className="mt-4 w-full" onClick={() => start(null)}>Посмотреть</Button> : !isStarted ? (
          <div className="mt-4">
            {canSmell && (
              <div className="mb-3 flex items-center gap-2" role="group" aria-label="Что сравниваем">
                <span className={TEXT}>Сравнить</span>
                {[false, true].map((value) => <button key={String(value)} type="button" aria-pressed={isScent === value} className={`chip ${isScent === value ? 'chip-active' : ''}`} onClick={() => { setIsScent(value); setFates({}); }}>{value ? 'Запах' : 'Урожай'}</button>)}
              </div>
            )}
            <p className={TEXT}>Сначала сделайте прогноз. {isScent ? 'Какое растение будет пахнуть сильнее?' : 'Какое растение даст лучший урожай?'}</p>
            <div className="mt-2 grid gap-2" style={{ gridTemplateColumns: `repeat(${runs.length}, minmax(0, 1fr))` }}>
              {runs.map((_, i) => <Button key={i} size="sm" ariaLabel={`Растение ${PLANT_NAMES[i]}, ${labels[i]}`} variant={lesson || guess === null || guess === i ? 'primary' : 'outline'} onClick={() => (lesson ? start(i) : setGuess(i))}>{PLANT_NAMES[i]}</Button>)}
            </div>
            {guess !== null && (
              <div className="mt-3">
                <p className={TEXT}>А что будет с {runs.length > 2 ? 'остальными' : 'другим'}? Можно не отвечать.</p>
                {runs.map((_, i) => i !== guess && (
                  <div key={i} className="mt-2 flex items-center gap-2" role="group" aria-label={`Прогноз для растения ${PLANT_NAMES[i]}`}>
                    <PlantBadge index={i} />
                    <div className="grid flex-1 grid-cols-[auto_auto_auto] gap-1">
                      {(Object.keys(FATES) as Fate[]).map((fate) => <button key={fate} type="button" aria-pressed={fates[i] === fate} className={`chip justify-center !px-1 !text-xs ${fates[i] === fate ? 'chip-active' : ''}`} onClick={() => setFates({ ...fates, [i]: fate })}>{FATES[fate]}</button>)}
                    </div>
                  </div>
                ))}
                <Button className="mt-4 w-full" onClick={() => start(guess)}>Начать опыт</Button>
              </div>
            )}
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
            <h2 className={TITLE} aria-live="polite">{isRight === null ? 'Вот что вышло' : isRight ? 'Прогноз сбылся!' : 'Вышло иначе, чем вы думали'}</h2>
            <ul className="mt-2 space-y-3">
              {runs.map((run, i) => (
                <li key={i} className="flex gap-2">
                  <PlantBadge index={i} />
                  <div className={`min-w-0 ${TEXT}`}>
                    <p><b>{labels[i]}</b>{winners.includes(i) && <span className="ml-1.5 rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-900">{isScent ? 'Сильнее пахнет' : 'Лучший'}</span>}</p>
                    <p>{describeRun(run, bushes && 'от обычного урожая')}</p>
                    {run.scent !== undefined && <p>Запах {describeStrength(run.scent)}: {run.scent} из 100.</p>}
                    {fates[i] && i !== guess && <p className="text-xs text-surface-500 dark:text-surface-400">Ваш прогноз: {FATES[fates[i]].toLowerCase()}. {fates[i] === getFate(i) ? 'Сбылся ✓' : `Вышло: ${FATES[getFate(i)].toLowerCase()}`}</p>}
                    {run.lines.filter((line) => line.points <= -3).slice(0, 2).map((line) => <p key={line.key} className="text-xs text-surface-500 dark:text-surface-400">{line.title}: {Math.round(line.points)}% качества</p>)}
                    {traits?.[i].map(({ text, result }) => <p key={text} className="text-xs text-surface-600 dark:text-surface-300"><b className="inline-block first-letter:uppercase">{text}:</b> {result}</p>)}
                    {weakSpots && weakSpots[i].length > 0 && (
                      <ul className="mt-1 space-y-0.5">
                        {weakSpots[i].map(({ stage, factor: key, loss, delay }) => (
                          <li key={stage + key} className="text-xs"><b>{CARE_STAGE_NAMES[stage]}, {findFactor(key).label.toLowerCase()} {findFactor(key).format(plans![i][stage][key])}:</b> {loss >= 100 ? 'урожая не будет' : loss > 0 ? `минус ${loss}% урожая` : `дольше на ${delay} дн.`}</li>
                        ))}
                      </ul>
                    )}
                    {weakSpots && weakSpots[i].length === 0 && <p className="text-xs text-surface-500 dark:text-surface-400">{run.harvest >= 90 ? 'Заметных ошибок в уходе нет.' : 'Каждая ошибка по отдельности терпима, но вместе их слишком много.'}</p>}
                  </div>
                </li>
              ))}
            </ul>
            {weakSpots?.some((spots) => spots.length > 0) && <p className="mt-3 text-xs text-surface-500 dark:text-surface-400">Каждую ошибку мы проверили отдельно, как если бы остальной уход был безупречным.</p>}
            {traits?.some((list) => list.length > 0) && <p className="mt-3 text-xs text-surface-500 dark:text-surface-400">Каждую черту мы проверили отдельно, как если бы в остальном куст был обычным.</p>}
            {winners.length === 0 && <p className={`mt-3 ${TEXT}`}>Урожая нет ни у кого. {plans ? 'Начните с ошибок, которые названы выше.' : bushes ? 'Попробуйте условия помягче.' : 'Попробуйте значения помягче.'}</p>}
            {winners.length === runs.length && <p className={`mt-3 ${TEXT}`}>{bushes ? `Разницы нет: в таких условиях ${plan.isGraft ? 'корни не важны' : 'характер не важен'}. Попробуйте другое испытание.` : 'Разницы почти нет: в этих пределах растению всё равно.'}</p>}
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
              {winners.length > 0 && !plans && !bushes && !applied && <Button variant="outline" onClick={() => setApplied(applyToGarden(factor, values[winners[0]]))}>Как у {PLANT_NAMES[winners[0]]} – в мой сад</Button>}
              {applied && <p className={`rounded-xl bg-primary-100 p-3 text-primary-900 dark:bg-primary-900/50 dark:text-primary-100 text-sm`} role="status">{applied}</p>}
              <button type="button" className="py-2 text-sm text-surface-600 underline underline-offset-2 dark:text-surface-300" onClick={onBack}>Ко всем опытам</button>
            </div>
          </Card>

          <StudyCard study={study} before={getBookStatus(past.book).rank?.name} grown={findGrown({ ...past, labBook: past.book }, { ...past, labBook: study.book })} />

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
