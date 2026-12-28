import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Experiment } from '../components/Lab/Experiment';
import type { ExperimentPlan } from '../components/Lab/Experiment';
import { createPlan, PlanForm } from '../components/Lab/PlanForm';
import { Button, Card, Icon, TabBar } from '../components/UI';
import { findStrain } from '../config/seeds/registry';
import { findFactor, LESSONS, PLANT_NAMES } from '../data/labText';
import type { Lesson } from '../data/labText';
import { useGameStore } from '../store/gameStore';
import type { LabNote } from '../store/lab';

const TITLE = 'font-semibold text-surface-800 dark:text-surface-100';
const MUTED = 'text-xs text-surface-500 dark:text-surface-400';

const planLesson = (lesson: Lesson): ExperimentPlan => ({ ...createPlan(lesson.strainId, lesson.factor), values: lesson.values, lesson });

const describeNote = ({ factor, values, results }: LabNote) => {
  const { format } = findFactor(factor);
  return values.map((value, i) => `${PLANT_NAMES[i]}: ${format(value)} – ${results[i].outcome === 'ripe' ? `${results[i].harvest}%` : results[i].outcome === 'dead' ? 'погибло' : 'не созрело'}`).join('; ');
};

/** Лаборатория: уроки, свои опыты и журнал */
export const Lab = () => {
  const { labLessons, labNotes } = useGameStore();
  const [params, setParams] = useSearchParams();
  const lesson = LESSONS.find((l) => l.id === params.get('lesson'));
  const [own, setOwn] = useState<{ plan: ExperimentPlan; isRunning: boolean; run: number }>(() => ({ plan: createPlan(), isRunning: false, run: 0 }));
  const isOwn = !lesson && params.has('own');

  const open = (next: Record<string, string>) => {
    setParams(next);
    window.scrollTo(0, 0);
  };
  const openOwn = (plan: ExperimentPlan) => {
    setOwn({ ...own, plan, isRunning: false });
    open({ own: '1' });
  };
  const nextLesson = lesson && LESSONS[LESSONS.indexOf(lesson) + 1];
  // План урока не должен собираться заново на каждом кадре
  const [lessonPlans] = useState(() => new Map(LESSONS.map((l) => [l.id, planLesson(l)])));

  const renderHome = () => (
    <>
      <p className="text-sm text-surface-700 dark:text-surface-200">Задайте вопрос, а растения ответят. Вся их жизнь проходит за полминуты, сад при этом ничем не рискует.</p>
      <Button size="lg" className="w-full" onClick={() => openOwn(createPlan())}>Поставить свой опыт</Button>

      <Card>
        <div className="flex items-baseline justify-between gap-3">
          <h2 className={TITLE}>Уроки для начинающих</h2>
          <span className={`tabular-nums ${MUTED}`}>{labLessons.length} из {LESSONS.length}</span>
        </div>
        <ul className="mt-1">
          {LESSONS.map((l, i) => {
            const isDone = labLessons.includes(l.id);
            return (
              <li key={l.id} className="border-b border-surface-100 last:border-0 dark:border-surface-700">
                <button type="button" onClick={() => open({ lesson: l.id })} className="flex w-full items-center gap-3 py-3 text-left">
                  <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold ${isDone ? 'bg-primary-600 text-white' : 'bg-surface-100 text-surface-700 dark:bg-surface-600 dark:text-surface-100'}`}>{isDone ? '✓' : i + 1}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-bold text-surface-800 dark:text-surface-100">{l.title}</span>
                    <span className={`block ${MUTED}`}>{isDone ? l.rule : l.question}</span>
                  </span>
                  <span className="sr-only">{isDone ? 'пройден' : ''}</span>
                  <span aria-hidden="true" className="text-surface-400">›</span>
                </button>
              </li>
            );
          })}
        </ul>
      </Card>

      {labNotes.length > 0 && (
        <Card>
          <h2 className={TITLE}>Журнал опытов</h2>
          <ul className="mt-1">
            {labNotes.map((note) => {
              const strain = findStrain(note.strainId);
              return (
                <li key={note.at} className="border-b border-surface-100 last:border-0 dark:border-surface-700">
                  <button type="button" disabled={!strain} onClick={() => openOwn({ ...createPlan(note.strainId, note.factor), values: note.values })} className="w-full py-2.5 text-left">
                    <span className="block text-sm font-medium text-surface-800 dark:text-surface-100">{strain?.name ?? 'Удалённый сорт'}: {findFactor(note.factor).label.toLowerCase()}{note.isRight && ' ✓'}</span>
                    <span className={`block ${MUTED}`}>{describeNote(note)}</span>
                  </button>
                </li>
              );
            })}
          </ul>
          <p className={`mt-2 ${MUTED}`}>Нажмите на запись, чтобы повторить опыт с другими условиями. Галочка – вы угадали.</p>
        </Card>
      )}

      <Card>
        <details className="text-sm text-surface-700 dark:text-surface-200">
          <summary className={`cursor-pointer ${TITLE}`}>Насколько это похоже на жизнь</summary>
          <p className="mt-2">Модель показывает, куда ведёт ошибка и по каким признакам её видно. Точный вес и сроки она не предскажет: в жизни растения зреют дольше, чем в игре, и каждое немного своё.</p>
          <p className="mt-2">Условия в опыте не меняются от начала до конца. Поэтому лаборатория строже сада: там уснувшее растение вас дождётся, а здесь засуха, холод и голод его губят.</p>
          <p className="mt-2">Уроки про огородные растения близки к жизни. Канна растёт здесь только по правилам игры.</p>
        </details>
      </Card>
    </>
  );

  return (
    <div className="min-h-screen bg-gradient-green pb-28">
      <div className="mx-auto max-w-md space-y-4 px-4 py-6">
        <div className="flex items-center gap-3">
          {(lesson || isOwn) && <button type="button" aria-label="Ко всем опытам" onClick={() => open({})} className="tile h-10 w-10 shrink-0"><Icon name="common.back" size="sm" /></button>}
          <h1 className="page-title min-w-0 flex-1">{lesson ? lesson.title : isOwn ? 'Свой опыт' : 'Лаборатория'}</h1>
        </div>
        {lesson ? (
          <Experiment key={lesson.id} plan={lessonPlans.get(lesson.id)!} onBack={() => open({})} onChange={() => openOwn(lessonPlans.get(lesson.id)!)} onNext={nextLesson && (() => open({ lesson: nextLesson.id }))} />
        ) : isOwn && own.isRunning ? (
          <Experiment key={own.run} plan={own.plan} onBack={() => open({})} onChange={() => { setOwn({ ...own, isRunning: false }); window.scrollTo(0, 0); }} />
        ) : isOwn ? (
          <PlanForm key={own.run} plan={own.plan} onStart={(plan) => { setOwn({ plan, isRunning: true, run: own.run + 1 }); window.scrollTo(0, 0); }} />
        ) : renderHome()}
      </div>
      <TabBar />
    </div>
  );
};
