import { useState } from 'react';
import { TROUBLES } from '../../data/knowledge';
import type { TroubleId } from '../../data/knowledge';
import { DETAILS } from '../../data/troubles';
import { getOptions } from '../../utils/examText';

const OPTION = 'w-full rounded-xl border border-surface-200 bg-white px-3 py-2.5 text-left text-sm font-medium text-surface-800 disabled:opacity-50 dark:border-surface-600 dark:bg-surface-800 dark:text-surface-100';

interface GuessProps {
  plantId: string;
  id: TroubleId;
  /** Все беды растения: похожая, но настоящая не была бы ошибкой */
  others: TroubleId[];
  /** isRight – верно с первого раза */
  onAnswer: (isRight: boolean) => void;
}

/** Причина неизвестна: игрок смотрит на признаки и называет её сам */
export const Guess = ({ plantId, id, others, onAnswer }: GuessProps) => {
  const [wrong, setWrong] = useState<TroubleId[]>([]);
  const { signs, hint } = DETAILS[id];
  const answer = (option: TroubleId) => (option === id ? onAnswer(wrong.length === 0) : setWrong([...wrong, option]));
  return (
    <>
      <ul className="mt-1 space-y-1 text-sm text-surface-700 dark:text-surface-200">
        {signs.map(([place, text]) => <li key={place}><b>{place}.</b> {text}</li>)}
      </ul>
      <p className="mt-3 text-sm font-semibold text-surface-800 dark:text-surface-100">Как думаете, в чём дело?</p>
      <div className="mt-2 space-y-2">
        {getOptions(plantId, id, others).map((option) => (
          <button key={option} type="button" disabled={wrong.includes(option)} className={OPTION} onClick={() => answer(option)}>{TROUBLES[option].cause}</button>
        ))}
      </div>
      {wrong.length > 0 && <p role="status" className="mt-2 rounded-xl bg-amber-100 p-2.5 text-sm text-amber-900 dark:bg-amber-900/40 dark:text-amber-100">Не похоже. {hint}</p>}
    </>
  );
};
