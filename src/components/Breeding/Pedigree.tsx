import { formatGeneration } from '../../config/seeds/breeding';
import { findStrain } from '../../config/seeds/registry';

/** Глубже предки обычно повторяются, а на телефоне не помещаются */
const MAX_DEPTH = 4;

const Ancestor = ({ id, name, role, depth }: { id: string; name: string; role?: string; depth: number }) => {
  const strain = findStrain(id);
  const own = strain?.own;
  return (
    <li>
      <span className="text-surface-500 dark:text-surface-400">{role}</span>{' '}
      <span className="font-medium">{strain?.name ?? name}</span>
      {own && <span className="ml-1 text-xs text-surface-500 dark:text-surface-400">{formatGeneration(own.generation)}</span>}
      {own && depth < MAX_DEPTH && <Parents id={id} depth={depth + 1} />}
    </li>
  );
};

/** Родители, а под ними их родители */
export const Parents = ({ id, depth = 1 }: { id: string; depth?: number }) => {
  const own = findStrain(id)?.own;
  if (!own) return null;
  const isSelfed = own.motherId === own.fatherId;
  return (
    <ul className={`space-y-1 text-sm text-surface-800 dark:text-surface-100 ${depth > 1 ? 'mt-1 ml-1 pl-3 border-l-2 border-primary-200 dark:border-surface-600' : ''}`}>
      <Ancestor id={own.motherId} name={own.motherName} role={isSelfed ? 'Самоопыление:' : 'Мать:'} depth={depth} />
      {!isSelfed && <Ancestor id={own.fatherId} name={own.fatherName} role="Отец:" depth={depth} />}
    </ul>
  );
};
