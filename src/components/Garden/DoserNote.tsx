import { Link } from 'react-router-dom';
import { useGameStore } from '../../store/gameStore';
import type { DoserState } from '../../utils/doser';
import { Icon } from '../UI';

const LINK = 'font-bold underline underline-offset-2';

/** Работает ли дозатор, а если нет – чего ему не хватает */
export const DoserNote = ({ state }: { state: DoserState }) => (
  <div className={`mt-2 flex items-start gap-2 rounded-lg p-2 text-sm ${state.isOk ? 'bg-green-50 text-green-800 dark:bg-green-900/30 dark:text-green-200' : 'bg-amber-50 text-amber-900 dark:bg-amber-900/30 dark:text-amber-100'}`}>
    <Icon name={state.isOk ? 'common.success' : 'common.info'} size="sm" className="mt-0.5 shrink-0" />
    <div className="min-w-0 space-y-1">
      <p>
        {state.text}
        {state.isOff && <> <button type="button" className={LINK} onClick={() => useGameStore.getState().setAutoFertilizerEnabled(true)}>Включить</button></>}
        {state.to && <> <Link to={state.to} className={LINK}>{state.label}</Link></>}
      </p>
      {state.more?.map((lack) => <p key={lack.to}>{lack.text} <Link to={lack.to} className={LINK}>{lack.label}</Link></p>)}
    </div>
  </div>
);
