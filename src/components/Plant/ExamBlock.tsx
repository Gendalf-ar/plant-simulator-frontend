import { useEffect, useRef, useState } from 'react';
import { useTip } from '../../store/friendsStore';
import { Guess } from './Guess';
import { Link } from 'react-router-dom';
import { STEPS, THEMES, TROUBLES } from '../../data/knowledge';
import type { TroubleId } from '../../data/knowledge';
import { DETAILS } from '../../data/troubles';
import { useGameStore } from '../../store/gameStore';
import { getExamKey } from '../../store/knowledge';
import type { PlantState } from '../../types/plant';
import { findTroubles, isMystery } from '../../utils/exam';
import { explainTrouble } from '../../utils/examText';
import { isDead } from '../../utils/flooding';
import { getForecast } from '../../utils/forecast';
import { getKnowledge } from '../../utils/knowledge';
import { isRipe } from '../../utils/plantNeeds';

const TEXT = 'text-sm text-surface-700 dark:text-surface-200';
const MUTED = 'text-xs text-surface-600 dark:text-surface-300';
const LINK = 'py-1.5 text-xs underline underline-offset-2 text-surface-600 dark:text-surface-300';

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
  const troubles = findTroubles(plant, game.selectedEquipment);
  const id = picked && troubles.includes(picked) ? picked : troubles.at(0);
  const tip = useTip(plant.plantId, id);
  if (isDead(plant) || isRipe(plant)) return null;

  const steps = THEMES.map((theme) => ({ ...theme, ...getKnowledge(game, theme.id) }));
  const isUnknown = !!id && isMystery(plant, id, game);
  const forecast = steps.filter((t) => t.step === STEPS.length - 1).flatMap((t) => getForecast(plant, t.id));

  return (
    <section ref={block} aria-label="Что с растением?" className={`rounded-xl p-3 ${id ? 'bg-amber-50 dark:bg-amber-900/20' : 'bg-surface-50 dark:bg-surface-700'}`}>
      <h3 className="text-sm font-bold text-surface-800 dark:text-surface-100">Что с растением?</h3>
      {!id && <p className={`mt-1 ${TEXT}`}>Растению хорошо.</p>}
      {troubles.length > 1 && (
        <div className="mb-2 mt-2 flex flex-wrap gap-1.5">
          {troubles.map((t) => <button key={t} type="button" aria-pressed={t === id} className={`chip max-w-full whitespace-normal text-left ${t === id ? 'chip-active' : ''}`} onClick={() => setPicked(t)}>{isMystery(plant, t, game) ? TROUBLES[t].sign : TROUBLES[t].cause}</button>)}
        </div>
      )}
      {tip && isUnknown && (
        <div className="my-2 rounded-xl bg-white p-2.5 dark:bg-surface-800">
          <p className={TEXT}><b>{tip.friendName}</b> знает, в чём дело. Можно сначала подумать, а можно сразу посмотреть.</p>
          {/* С другом тоже учатся, поэтому подсказка от него знаний не лишает */}
          <button type="button" className="chip mt-2 max-w-full whitespace-normal text-left" onClick={() => game.setExam(plant.plantId, id, true)}>Открыть подсказку</button>
        </div>
      )}
      {id && (isUnknown
        ? <Guess key={id} plantId={plant.plantId} id={id} others={troubles} onAnswer={(isRight) => game.setExam(plant.plantId, id, isRight)} />
        : <Answer plant={plant} id={id} step={Math.max(getKnowledge(game, TROUBLES[id].theme).step, tip ? 2 : 0)} />)}
      {tip && !isUnknown && <p className={`mt-2 ${MUTED}`}>Подсказал друг: {tip.friendName}</p>}
      {forecast.length > 0 && (
        <>
          <p className="mt-3 text-sm font-semibold text-surface-800 dark:text-surface-100">Что будет дальше</p>
          <ul className={`mt-1 space-y-1 ${TEXT}`}>{forecast.map((line) => <li key={line}>{line}</li>)}</ul>
        </>
      )}
      <div className="mt-1 flex items-center justify-between gap-3">
        <Link to="/lab?tab=book" state={{ toKnowledge: true }} className={LINK}>Мои знания</Link>
        {isUnknown && !tip && <button type="button" className={LINK} onClick={() => game.setExam(plant.plantId, id, false)}>Подскажите ответ</button>}
      </div>
    </section>
  );
};
