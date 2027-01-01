import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Book } from '../components/Lab/Book';
import { BushForm } from '../components/Lab/BushForm';
import { CareForm } from '../components/Lab/CareForm';
import { Experiment } from '../components/Lab/Experiment';
import { GraftForm } from '../components/Lab/GraftForm';
import type { ExperimentPlan } from '../components/Lab/Experiment';
import type { LabMode } from '../components/Lab/ModeSwitch';
import { PlanForm } from '../components/Lab/PlanForm';
import { Rescue } from '../components/Lab/Rescue';
import { Review } from '../components/Lab/Review';
import { Weekly, WeeklyCard } from '../components/Lab/Weekly';
import { Button, Card, Icon, TabBar } from '../components/UI';
import { findStrain } from '../config/seeds/registry';
import { findFactor, LESSONS, PLANT_NAMES } from '../data/labText';
import type { Lesson } from '../data/labText';
import { PATIENTS } from '../data/patients';
import { useGameStore } from '../store/gameStore';
import { decodeReview } from '../utils/careLog';
import { createBushPlan, createCarePlan, createGraftPlan, createPlan, getOrdinaryBush } from '../utils/labPlan';
import { readBook } from '../utils/labStudy';
import { decodeCare, decodePlan, decodeWeek } from '../utils/labShare';
import { Case, CaseCard, CaseList } from '../components/Lab/Case';
import { getOpenCases } from '../data/labCases';
import type { CloneLine } from '../store/clones';
import type { LabNote } from '../store/lab';

const TITLE = 'font-semibold text-surface-800 dark:text-surface-100';
const MUTED = 'text-xs text-surface-500 dark:text-surface-400';

const planLesson = (lesson: Lesson): ExperimentPlan => ({ ...createPlan(lesson.strainId, lesson.factor), values: lesson.values, lesson });

const describeNote = ({ factor, values, care, bushes, isScent, results }: LabNote) => {
  const { format } = findFactor(factor);
  return results.map(({ outcome, harvest, scent }, i) =>
    `${PLANT_NAMES[i]}${care ? '' : `: ${bushes ? bushes[i].name : format(values[i])}`} – ${outcome === 'ripe' ? (isScent && scent !== undefined ? `запах ${scent}` : `${harvest}%`) : outcome === 'dead' ? 'погибло' : 'не созрело'}`).join('; ');
};

/** Опыт из журнала, чтобы его повторить */
const planNote = ({ strainId, factor, values, care, bushes, setup, isScent }: LabNote): ExperimentPlan => {
  const strain = findStrain(strainId);
  if (bushes?.some((b) => b.rootId) && setup && strain) return { ...createGraftPlan(strain, bushes.flatMap(({ rootId }) => findStrain(rootId) ?? [])), base: setup };
  if (bushes && setup && strain) return { ...createBushPlan(strain, bushes), base: setup };
  if (!care) return { ...createPlan(strainId, factor), values, isScent };
  const plan = createCarePlan(strainId);
  return { ...plan, plans: decodeCare(plan.strain, care) ?? plan.plans, isScent };
};

/** Опыт с клоном из питомника */
const planClone = (clone?: CloneLine): ExperimentPlan | null => {
  const strain = clone && findStrain(clone.strainId);
  return strain ? createBushPlan(strain, [getOrdinaryBush(strain), clone]) : null;
};

interface RowProps { mark: string; isDone: boolean; title: string; text: string; onClick: () => void }

/** Строка списка: урок или больное растение */
const Row = ({ mark, isDone, title, text, onClick }: RowProps) => (
  <li className="border-b border-surface-100 last:border-0 dark:border-surface-700">
    <button type="button" onClick={onClick} className="flex w-full items-center gap-3 py-3 text-left">
      <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold ${isDone ? 'bg-primary-600 text-white' : 'bg-surface-100 text-surface-700 dark:bg-surface-600 dark:text-surface-100'}`}>{isDone ? '✓' : mark}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-bold text-surface-800 dark:text-surface-100">{title}</span>
        <span className={`block ${MUTED}`}>{text}</span>
      </span>
      {isDone && <span className="sr-only">пройдено</span>}
      <span aria-hidden="true" className="text-surface-400">›</span>
    </button>
  </li>
);

/** Лаборатория: уроки, больные растения, свои опыты и журнал */
export const Lab = () => {
  const { labLessons, labNotes, labRescued, labBook, clones } = useGameStore();
  const book = useMemo(() => readBook({ labBook, labLessons, labNotes }), [labBook, labLessons, labNotes]);
  const [params, setParams] = useSearchParams();
  const lesson = LESSONS.find((l) => l.id === params.get('lesson'));
  const [own, setOwn] = useState<{ plan: ExperimentPlan; isRunning: boolean; run: number }>(() => ({ plan: planClone(clones.find((c) => c.id === params.get('clone'))) ?? createPlan(), isRunning: false, run: 0 }));
  const patient = PATIENTS.find((p) => p.id === params.get('patient'));
  const task = getOpenCases().find((c) => c.id === params.get('case'));
  const openCase = (id: string) => open({ case: id });
  const nextPatient = PATIENTS.find((p) => p.id !== patient?.id && !labRescued.includes(p.id));
  const code = params.get('try');
  const shared = useMemo(() => decodePlan(code), [code]);
  const reviewCode = params.get('review');
  const review = useMemo(() => decodeReview(reviewCode), [reviewCode]);
  const invite = decodeWeek(code);
  const isWeekly = !lesson && !patient && !task && (invite !== null || params.has('week'));
  const isOwn = !lesson && !patient && !task && params.has('own');
  const tab = params.get('tab') ?? 'lessons';

  const open = (next: Record<string, string>) => {
    setParams(next);
    window.scrollTo(0, 0);
  };
  const openOwn = (plan: ExperimentPlan) => {
    setOwn({ ...own, plan, isRunning: false });
    open({ own: '1' });
  };
  const openMode = (mode: LabMode, strainId: string) => {
    if (mode === 'graft') {
      const strain = findStrain(strainId);
      setOwn({ ...own, plan: createGraftPlan(strain?.category === 'tomato' ? strain : createPlan().strain) });
      return;
    }
    const clone = clones.find((c) => c.strainId === strainId) ?? clones.find((c) => findStrain(c.strainId));
    setOwn({ ...own, plan: mode === 'care' ? createCarePlan(strainId) : mode === 'factor' ? createPlan(strainId) : planClone(clone) ?? createBushPlan(createPlan(strainId).strain) });
  };
  const start = (plan: ExperimentPlan) => {
    setOwn({ plan, isRunning: true, run: own.run + 1 });
    window.scrollTo(0, 0);
  };
  const nextLesson = lesson && LESSONS[LESSONS.indexOf(lesson) + 1];
  // План урока не должен собираться заново на каждом кадре
  const [lessonPlans] = useState(() => new Map(LESSONS.map((l) => [l.id, planLesson(l)])));

  const renderHome = () => (
    <>
      <p className="text-sm text-surface-700 dark:text-surface-200">Задайте вопрос, а растения ответят. Вся их жизнь проходит за полминуты, сад при этом ничем не рискует.</p>
      <Button size="lg" className="w-full" onClick={() => openOwn(createPlan())}>Поставить свой опыт</Button>
      <Button variant="outline" className="w-full" onClick={() => openOwn(createCarePlan())}>Сравнить уход по этапам</Button>

      <WeeklyCard onOpen={() => open({ week: '1' })} />
      <CaseCard onOpen={openCase} />

      <div className="flex gap-1.5" role="group" aria-label="Что показать">
        {([['lessons', 'Уроки'], ['book', 'Книга'], ['rescue', 'Больные'], ['journal', 'Журнал']] as const).map(([key, label]) => (
          <button key={key} type="button" aria-pressed={tab === key} className={`chip flex-1 justify-center !px-2 ${tab === key ? 'chip-active' : ''}`} onClick={() => setParams({ tab: key }, { replace: true })}>{label}</button>
        ))}
      </div>

      {tab === 'lessons' && (
        <Card>
          <div className="flex items-baseline justify-between gap-3">
            <h2 className={TITLE}>Уроки для начинающих</h2>
            <span className={`tabular-nums ${MUTED}`}>{labLessons.length} из {LESSONS.length}</span>
          </div>
          <ul className="mt-1">
            {LESSONS.map((l, i) => <Row key={l.id} mark={String(i + 1)} isDone={labLessons.includes(l.id)} title={l.title} text={labLessons.includes(l.id) ? l.rule : l.question} onClick={() => open({ lesson: l.id })} />)}
          </ul>
        </Card>
      )}

      {tab === 'book' && <Book book={book} onStart={openOwn} />}

      {tab === 'rescue' && (
        <Card>
          <div className="flex items-baseline justify-between gap-3">
            <h2 className={TITLE}>Спасите растение</h2>
            <span className={`tabular-nums ${MUTED}`}>{labRescued.length} из {PATIENTS.length}</span>
          </div>
          <p className={`mt-1 ${MUTED}`}>Осмотрите больного, поймите, что случилось, и помогите. Ошибиться не страшно: можно попробовать ещё раз.</p>
          <ul className="mt-1">
            {PATIENTS.map((p, i) => <Row key={p.id} mark={String(i + 1)} isDone={labRescued.includes(p.id)} title={labRescued.includes(p.id) ? p.causes[0] : findStrain(p.strainId)?.name ?? ''} text={labRescued.includes(p.id) ? p.rule : p.story} onClick={() => open({ patient: p.id })} />)}
          </ul>
        </Card>
      )}

      {tab === 'rescue' && <CaseList onOpen={openCase} />}

      {tab === 'journal' && labNotes.length === 0 && <Card><p className="text-sm text-surface-700 dark:text-surface-200">Здесь появятся ваши опыты: условия и чем всё закончилось.</p></Card>}
      {tab === 'journal' && labNotes.length > 0 && (
        <Card>
          <h2 className={TITLE}>Журнал опытов</h2>
          <ul className="mt-1">
            {labNotes.map((note) => {
              const strain = findStrain(note.strainId);
              return (
                <li key={note.at} className="border-b border-surface-100 last:border-0 dark:border-surface-700">
                  <button type="button" disabled={!strain} onClick={() => openOwn(planNote(note))} className="w-full py-2.5 text-left">
                    <span className="block text-sm font-medium text-surface-800 dark:text-surface-100">{strain?.name ?? 'Удалённый сорт'}: {note.bushes?.some((b) => b.rootId) ? 'прививка' : note.bushes ? 'сравнение клонов' : note.care ? 'уход по этапам' : findFactor(note.factor).label.toLowerCase()}{note.isRight && ' ✓'}</span>
                    <span className={`block ${MUTED}`}>{describeNote(note)}</span>
                  </button>
                </li>
              );
            })}
          </ul>
          <p className={`mt-2 ${MUTED}`}>Нажмите на запись, чтобы повторить опыт с другими условиями. Галочка – прогноз сбылся.</p>
        </Card>
      )}

      <Card>
        <details className="text-sm text-surface-700 dark:text-surface-200">
          <summary className={`cursor-pointer ${TITLE}`}>Насколько это похоже на жизнь</summary>
          <p className="mt-2">Модель показывает, куда ведёт ошибка и по каким признакам её видно. Точный вес и сроки она не предскажет: в жизни растения зреют дольше, чем в игре, и каждое немного своё.</p>
          <p className="mt-2">Условия в опыте держатся ровно, а в уходе по этапам меняются только вместе с возрастом растения. Поэтому лаборатория строже сада: там уснувшее растение вас дождётся, а здесь засуха, холод и голод его губят.</p>
          <p className="mt-2">Уроки про огородные растения близки к жизни. Канна растёт здесь только по правилам игры.</p>
        </details>
      </Card>
    </>
  );

  return (
    <div className="min-h-screen bg-gradient-green pb-28">
      <div className="mx-auto max-w-md space-y-4 px-4 py-6">
        <div className="flex items-center gap-3">
          {(lesson || patient || task || review || isOwn || shared || isWeekly) && <button type="button" aria-label="Назад в лабораторию" onClick={() => open(patient || task ? { tab: 'rescue' } : {})} className="tile h-10 w-10 shrink-0"><Icon name="common.back" size="sm" /></button>}
          <h1 className="page-title min-w-0 flex-1">{lesson ? lesson.title : patient ? 'Спасите растение' : task ? 'Что пошло не так?' : review ? 'Разбор урожая' : isWeekly ? 'Опыт недели' : isOwn ? 'Свой опыт' : shared ? 'Опыт от друга' : 'Лаборатория'}</h1>
        </div>
        {lesson ? (
          <Experiment key={lesson.id} plan={lessonPlans.get(lesson.id)!} onBack={() => open({})} onChange={() => openOwn(lessonPlans.get(lesson.id)!)} onNext={nextLesson && (() => open({ lesson: nextLesson.id }))} />
        ) : patient ? (
          <Rescue key={patient.id} patient={patient} onBack={() => open({ tab: 'rescue' })} onNext={nextPatient && (() => open({ patient: nextPatient.id }))} />
        ) : task ? (
          <Case key={task.id} task={task} onBack={() => open({ tab: 'rescue' })} />
        ) : review ? (
          <Review key={reviewCode} {...review} onBack={() => open({})} onChange={openOwn} />
        ) : isWeekly ? (
          <Weekly key={code} from={invite} onBack={() => open({})} />
        ) : isOwn && own.isRunning ? (
          <Experiment key={own.run} plan={own.plan} onBack={() => open({})} onChange={() => { setOwn({ ...own, isRunning: false }); window.scrollTo(0, 0); }} />
        ) : isOwn && own.plan.isGraft ? (
          <GraftForm key={`graft-${own.run}`} plan={own.plan} onStart={start} onSwitch={openMode} />
        ) : isOwn && own.plan.bushes ? (
          <BushForm key={`bush-${own.run}`} plan={own.plan} onStart={start} onSwitch={openMode} />
        ) : isOwn && own.plan.plans ? (
          <CareForm key={`care-${own.run}`} plan={own.plan} onStart={start} onSwitch={openMode} />
        ) : isOwn ? (
          <PlanForm key={own.run} plan={own.plan} onStart={start} onSwitch={openMode} />
        ) : shared ? (
          <Experiment key={code} plan={shared} isShared onBack={() => open({})} onChange={() => openOwn(shared)} />
        ) : (
          <>
            {code && <Card><p className="text-sm text-surface-700 dark:text-surface-200" role="status">Опыт по ссылке не открылся: она повреждена или такого сорта в игре нет. Зато можно поставить свой.</p></Card>}
            {renderHome()}
          </>
        )}
      </div>
      <TabBar />
    </div>
  );
};
