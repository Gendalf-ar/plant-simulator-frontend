import { Link } from 'react-router-dom';
import { getWeek } from '../../data/events';
import { getLabCase } from '../../data/labCases';
import { LESSONS } from '../../data/labText';
import { getLabWeek } from '../../data/labWeeks';
import { PATIENTS } from '../../data/patients';
import { useGameStore } from '../../store/gameStore';
import { Icon } from '../UI';

/** Вход в лабораторию из сада: следующий урок, а после них – свои опыты */
export const LabCard = () => {
  const done = useGameStore((s) => s.labLessons);
  const rescued = useGameStore((s) => s.labRescued);
  const patient = PATIENTS.find((p) => !rescued.includes(p.id));
  const laws = useGameStore((s) => Object.keys(s.labBook?.laws ?? {}).length);
  const week = getWeek();
  const isWeekDone = useGameStore((s) => s.labWeek?.week === week);
  const task = getLabCase(week);
  const isCase = useGameStore((s) => !s.labCases[task.id]?.isSolved) && isWeekDone;
  const next = LESSONS.find((lesson) => !done.includes(lesson.id));
  return (
    <Link to={next ? `/lab?lesson=${next.id}` : patient ? `/lab?patient=${patient.id}` : isCase ? `/lab?case=${task.id}` : isWeekDone ? '/lab?tab=book' : '/lab?week=1'} state={{ toBook: true }} className="mb-3 flex items-center gap-3 rounded-xl bg-white p-3 shadow-card dark:bg-surface-800">
      <span className="tile h-14 w-14 shrink-0"><Icon name="nav.lab" size="xl" /></span>
      <span className="min-w-0 flex-1">
        <span className="block font-bold text-surface-800 dark:text-surface-100">{next ? next.question : patient ? 'Спасите растение' : isCase ? 'Что пошло не так?' : isWeekDone ? 'Книга открытий' : `Опыт недели: ${getLabWeek(week).title.toLowerCase()}`}</span>
        <span className="block text-sm text-surface-600 dark:text-surface-300">{next ? `Опыт на полминуты: ${next.title.toLowerCase()}. Урок ${LESSONS.indexOf(next) + 1} из ${LESSONS.length}` : patient ? `Поймите, чем оно болеет, и помогите. Спасено ${rescued.length} из ${PATIENTS.length}` : isCase ? `${task.title}. Найдите по дневнику, что сгубило растение` : isWeekDone ? `Что ещё неизвестно о растениях? Открыто законов: ${laws}` : getLabWeek(week).story}</span>
      </span>
      <span aria-hidden="true" className="text-surface-400">›</span>
    </Link>
  );
};
