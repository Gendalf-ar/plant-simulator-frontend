import { useState } from 'react';
import { formatGeneration, getStability } from '../../config/seeds/breeding';
import type { OwnStrain } from '../../config/seeds/breeding';
import { findStrain } from '../../config/seeds/registry';
import { useNotification } from '../../hooks/useNotification';
import { MAX_NAME, MAX_NOTE } from '../../store/breeding';
import { useGameStore } from '../../store/gameStore';
import { formatGrowthTime } from '../../utils/harvestReward';
import { NatureTraits } from '../Plant/NatureTraits';
import { StrainPicture } from '../Art/StrainPicture';
import { Button } from '../UI';
import { StrainBadges, StrainTraits } from '../UI/StrainTraits';
import { Parents } from './Pedigree';

const FIELD = 'w-full px-3 py-2 rounded-lg border border-surface-200 dark:border-surface-600 bg-white dark:bg-surface-900 text-sm text-surface-800 dark:text-surface-100 placeholder-surface-400';
const LABEL = 'block text-sm font-medium text-surface-700 dark:text-surface-200';

const Details = ({ own }: { own: OwnStrain }) => {
  const { album, renameStrain, setStrainNote, getDeleteProblem, deleteStrain } = useGameStore();
  const { success, error } = useNotification();
  const [name, setName] = useState(own.name);
  const [note, setNote] = useState(own.note);
  const strain = findStrain(own.id)!;
  const grown = album[own.id];

  const handleRename = () => {
    if (name.trim() === own.name) return;
    if (renameStrain(own.id, name)) success('Название изменено');
    else setName(own.name);
  };
  const handleDelete = () => {
    const problem = getDeleteProblem(own.id);
    if (problem) error(problem);
    else if (window.confirm(`Удалить сорт «${own.name}» вместе с семенами? Вернуть его нельзя.`)) deleteStrain(own.id);
  };

  return (
    <div className="mt-3 space-y-4 border-t border-surface-200 dark:border-surface-700 pt-3">
      <label className={LABEL}>
        Название
        <input type="text" value={name} maxLength={MAX_NAME} onChange={(e) => setName(e.target.value)} onBlur={handleRename} className={`mt-1 ${FIELD}`} />
      </label>
      <label className={LABEL}>
        Заметки
        <textarea value={note} maxLength={MAX_NOTE} rows={3} onChange={(e) => setNote(e.target.value)} onBlur={() => note !== own.note && setStrainNote(own.id, note)} placeholder="Чем хорош, что с ним делать дальше" className={`mt-1 ${FIELD}`} />
      </label>
      <div className="text-sm text-surface-800 dark:text-surface-100">
        <StrainTraits strain={strain} />
        <p className="mt-2 text-xs text-surface-500 dark:text-surface-400">
          Растёт {formatGrowthTime(strain)}{strain.isAutoflower !== undefined && (strain.isAutoflower ? ', цветёт сам' : ', для цветения нужен свет 12/12')}.{' '}
          {grown ? `Урожаев: ${grown.harvests}, лучшее качество ${grown.bestQuality}%.` : 'Ещё не выращен.'}
        </p>
      </div>
      {own.bred && (
        <div className="text-surface-800 dark:text-surface-100">
          <h4 className={`${LABEL} mb-1`}>Отбор</h4>
          <NatureTraits nature={own.bred} />
          <p className="mt-1 text-xs text-surface-500 dark:text-surface-400">Столько в среднем прибавлено каждому семени. Опылите лучший куст его пыльцой, чтобы усилить отбор.</p>
        </div>
      )}
      <div>
        <h4 className={`${LABEL} mb-1`}>Родословная</h4>
        <Parents id={own.id} />
      </div>
      <Button size="sm" variant="outline" className="w-full" onClick={handleDelete}>Удалить карточку</Button>
    </div>
  );
};

/** Карточка сорта, который вывел игрок */
export const OwnStrainCard = ({ own }: { own: OwnStrain }) => {
  const [isOpen, setIsOpen] = useState(false);
  const seeds = useGameStore((s) => s.inventory.find((i) => i.id === own.id)?.quantity ?? 0);
  const strain = findStrain(own.id);
  if (!strain) return null;
  return (
    <li className="rounded-xl bg-white dark:bg-surface-800 shadow-card p-3">
      <button type="button" aria-expanded={isOpen} onClick={() => setIsOpen(!isOpen)} className="flex w-full items-center gap-3 text-left">
        <span className="tile w-14 h-14 shrink-0"><StrainPicture strainId={own.id} className="w-12 h-12" /></span>
        <span className="flex-1 min-w-0">
          <span className="block font-bold leading-tight break-words text-surface-800 dark:text-surface-100">{own.name}</span>
          <span className="block text-xs text-surface-500 dark:text-surface-400">
            <b>{formatGeneration(own.generation)}</b>, семян: {seeds}, стабильность {getStability(strain)}%{own.bred && ', отбор'}{own.isBought && ', куплен на барахолке'}
          </span>
          <StrainBadges strain={strain} />
        </span>
        <span aria-hidden="true" className={`text-surface-400 transition-transform ${isOpen ? 'rotate-90' : ''}`}>›</span>
      </button>
      {isOpen && <Details own={own} />}
    </li>
  );
};
