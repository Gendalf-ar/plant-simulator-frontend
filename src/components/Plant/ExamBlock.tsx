import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { STEPS, THEMES, TROUBLES } from '../../data/knowledge';
import type { TroubleId } from '../../data/knowledge';
import { DETAILS } from '../../data/troubles';
import { useGameStore } from '../../store/gameStore';
import { getExamKey } from '../../store/knowledge';
import type { PlantState } from '../../types/plant';
import { explainTrouble, findTroubles, getOptions, isMystery } from '../../utils/exam';
import { isDead } from '../../utils/flooding';
import { getForecast } from '../../utils/forecast';
import { getKnowledge } from '../../utils/knowledge';
import { isRipe } from '../../utils/plantNeeds';

const TEXT = 'text-sm text-surface-700 dark:text-surface-200';
const MUTED = 'text-xs text-surface-600 dark:text-surface-300';
const LINK = 'py-1.5 text-xs underline underline-offset-2 text-surface-600 dark:text-surface-300';
const OPTION = 'w-full rounded-xl border border-surface-200 bg-white px-3 py-2.5 text-left text-sm font-medium text-surface-800 disabled:opacity-50 dark:border-surface-600 dark:bg-surface-800 dark:text-surface-100';

/** Причина неизвестна: игрок смотрит на признаки и называет её сам */
const Guess = ({ plant, id, others }: { plant: PlantState; id: TroubleId; others: TroubleId[] }) => {
  const setExam = useGameStore((s) => s.setExam);
  const [wrong, setWrong] = useState<TroubleId[]>([]);
  const { signs, hint } = DETAILS[id];
  const answer = (option: TroubleId) => (option === id ? setExam(plant.plantId, id, wrong.length === 0) : setWrong([...wrong, option]));
  return (
    <>
      <ul className={`mt-1 space-y-1 ${TEXT}`}>
        {signs.map(([place, text]) => <li key={place}><b>{place}.</b> {text}</li>)}
      </ul>
      <p className="mt-3 text-sm font-semibold text-surface-800 dark:text-surface-100">Как думаете, в чём дело?</p>
      <div className="mt-2 space-y-2">
        {getOptions(plant.plantId, id, others).map((option) => (
          <button key={option} type="button" disabled={wrong.includes(option)} className={OPTION} onClick={() => answer(option)}>{TROUBLES[option].cause}</button>
        ))}
      </div>
      {wrong.length > 0 && <p role="status" className="mt-2 rounded-xl bg-amber-100 p-2.5 text-sm text-amber-900 dark:bg-amber-900/40 dark:text-amber-100">Не похоже. {hint}</p>}
    </>
  );
};

/** Причина известна. Чем больше игрок знает о теме, тем больше здесь написано */
const Answer = ({ plant, id, step }: { plant: PlantState; id: TroubleId; step: number }) => {
  const settings = useGameStore((s) => s.selectedEquipment);
  const setExam = useGameStore((s) => s.setExam);
  const isNoted = useGameStore((s) => getExamKey(plant.plantId, id) in s.exams);
  // Беду, которую игрок узнал сразу, тоже засчитаем, когда он с ней справится
  useEffect(() => {
    if (!isNoted) setExam(plant.plantId, id, true);
  }, [isNoted, setExam, plant.plantId, id]);
  const { act, why } = DETAILS[id];
  const { theme, sign, cause } = TROUBLES[id];
  const fact = step >= 2 ? explainTrouble(id, plant, settings, useGameStore.getState().externalTemperature) : null;
  return (
    <div className="mt-1 space-y-1.5">
      <p className="text-sm font-semibold text-surface-800 dark:text-surface-100">{cause}</p>
      <p className={TEXT}>{sign}. {act}</p>
      {step >= 2
        ? <p className={TEXT}><b>Отчего.</b> {fact && `${fact} `}{why}</p>
        : <p className={MUTED}>Отчего это бывает, вы увидите, когда будете лучше знать тему «{THEMES.find((t) => t.id === theme)!.name}».</p>}
    </div>
  );
};

/** «Что с растением?»: осмотр, причина и прогноз. Что здесь видно, зависит от знаний игрока */
export const ExamBlock = ({ plant }: { plant: PlantState }) => {
  const game = useGameStore();
  const [picked, setPicked] = useState<TroubleId | null>(null);
  const block = useRef<HTMLElement>(null);
  // Осмотр ниже рисунка: подвигаем окно, чтобы вопрос не пришлось искать
  useEffect(() => {
    if (findTroubles(plant, useGameStore.getState().selectedEquipment).length > 0) block.current?.scrollIntoView({ block: 'nearest' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  if (isDead(plant) || isRipe(plant)) return null;

  const troubles = findTroubles(plant, game.selectedEquipment);
  const id = picked && troubles.includes(picked) ? picked : troubles[0];
  const steps = THEMES.map((theme) => ({ ...theme, ...getKnowledge(game, theme.id) }));
  const isUnknown = !!id && isMystery(plant, id, game);
  const forecast = steps.filter((t) => t.step === STEPS.length - 1).flatMap((t) => getForecast(plant, t.id));

  return (
    <section ref={block} aria-label="Что с растением?" className={`rounded-xl p-3 ${id ? 'bg-amber-50 dark:bg-amber-900/20' : 'bg-surface-50 dark:bg-surface-700'}`}>
      <h3 className="text-sm font-bold text-surface-800 dark:text-surface-100">Что с растением?</h3>
      {!id && <p className={`mt-1 ${TEXT}`}>Растению хорошо.</p>}
      {troubles.length > 1 && (
        <div className="mb-2 mt-2 flex flex-wrap gap-1.5">
          {troubles.map((t) => <button key={t} type="button" aria-pressed={t === id} className={`chip ${t === id ? 'chip-active' : ''}`} onClick={() => setPicked(t)}>{isMystery(plant, t, game) ? TROUBLES[t].sign : TROUBLES[t].cause}</button>)}
        </div>
      )}
      {id && (isUnknown
        ? <Guess key={id} plant={plant} id={id} others={troubles} />
        : <Answer plant={plant} id={id} step={getKnowledge(game, TROUBLES[id].theme).step} />)}
      {forecast.length > 0 && (
        <>
          <p className="mt-3 text-sm font-semibold text-surface-800 dark:text-surface-100">Что будет дальше</p>
          <ul className={`mt-1 space-y-1 ${TEXT}`}>{forecast.map((line) => <li key={line}>{line}</li>)}</ul>
        </>
      )}
      <div className="mt-1 flex items-center justify-between gap-3">
        <Link to="/lab?tab=book" state={{ toKnowledge: true }} className={LINK}>Мои знания</Link>
        {isUnknown && <button type="button" className={LINK} onClick={() => game.setExam(plant.plantId, id, false)}>Подскажите ответ</button>}
      </div>
    </section>
  );
};
