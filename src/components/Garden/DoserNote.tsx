import { Link } from 'react-router-dom';
import type { DoserState } from '../../utils/doser';
import { Icon } from '../UI';

/** Работает ли дозатор, а если нет – чего ему не хватает */
export const DoserNote = ({ state }: { state: DoserState }) => (
  <p className={`mt-2 flex items-start gap-2 rounded-lg p-2 text-sm ${state.isOk ? 'bg-green-50 text-green-800 dark:bg-green-900/30 dark:text-green-200' : 'bg-amber-50 text-amber-900 dark:bg-amber-900/30 dark:text-amber-100'}`}>
    <Icon name={state.isOk ? 'common.success' : 'common.info'} size="sm" className="mt-0.5 shrink-0" />
    <span>{state.text}{state.to && <> <Link to={state.to} className="font-bold underline underline-offset-2">{state.label}</Link></>}</span>
  </p>
);
