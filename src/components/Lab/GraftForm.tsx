import { useState } from 'react';
import { getAllStrains } from '../../config/seeds/registry';
import { createTrial, describeTrial, TRIALS } from '../../data/labBush';
import { useGameStore } from '../../store/gameStore';
import { canGraft, getGraftNature, getPairKey } from '../../utils/graft';
import { describePair } from '../../utils/graftText';
import { createGraftPlan } from '../../utils/labPlan';
import { formatNature } from '../../utils/nature';
import { Button, Card } from '../UI';
import { Select } from '../UI/Select';
import type { ExperimentPlan } from './Experiment';
import { ModeSwitch } from './ModeSwitch';
import type { LabMode } from './ModeSwitch';
import { PlantBadge } from './PlantBadge';

const TITLE = 'font-semibold text-surface-800 dark:text-surface-100';
const MUTED = 'text-xs text-surface-500 dark:text-surface-400';
/** Вместе с растением на своих корнях получается три */
const MAX_ROOTS = 2;

interface GraftFormProps {
  plan: ExperimentPlan;
  onStart: (plan: ExperimentPlan) => void;
  onSwitch: (mode: LabMode, strainId: string) => void;
}

/** Томат на своих корнях против того же томата на чужих */
export const GraftForm = ({ plan: first, onStart, onSwitch }: GraftFormProps) => {
  const known = useGameStore((s) => s.graftsKnown);
  const tomatoes = getAllStrains().filter((s) => s.category === 'tomato');
  const [strain, setStrain] = useState(first.strain);
  const [base, setBase] = useState(first.base);
  const [rootIds, setRootIds] = useState<string[]>(() => (first.bushes ?? []).flatMap(({ rootId }) => (rootId ? [rootId] : [])));
  const roots = rootIds.flatMap((id) => tomatoes.find((s) => s.id === id) ?? []);

  const chooseScion = (id: string) => {
    const next = tomatoes.find((s) => s.id === id)!;
    const trial = TRIALS.find((t) => JSON.stringify(createTrial(strain, t.id)) === JSON.stringify(base));
    setStrain(next);
    setBase(createTrial(next, trial?.id ?? 'good'));
    setRootIds(rootIds.filter((r) => r !== id));
  };
  const toggle = (id: string) => setRootIds(rootIds.includes(id) ? rootIds.filter((r) => r !== id) : [...rootIds, id].slice(-MAX_ROOTS));

  return (
    <div className="space-y-4">
      <ModeSwitch mode="graft" onSwitch={(mode) => onSwitch(mode, strain.id)} />
      <Card>
        <label className={`block ${TITLE}`}>
          Какой томат прививаем
          <Select className="w-full font-normal" label="Какой томат прививаем" value={strain.id} options={tomatoes.map((s) => ({ value: s.id, label: s.name }))} onChange={chooseScion} />
        </label>
        <p className={`mt-2 ${MUTED}`}>Верхушка этого сорта вырастет на корнях другого. В опыте прививка приживается полностью, монеты и семена не тратятся.</p>
      </Card>

      <Card>
        <h2 className={TITLE}>На чьи корни</h2>
        <p className={`mt-1 ${MUTED}`}>До двух сортов. Ещё одно растение останется на своих корнях.</p>
        <ul className="mt-2">
          {tomatoes.filter((root) => canGraft(strain, root)).map((root) => {
            const isPicked = rootIds.includes(root.id);
            const isKnown = known.includes(getPairKey(strain.id, root.id));
            return (
              <li key={root.id} className="border-b border-surface-100 last:border-0 dark:border-surface-700">
                <button type="button" aria-pressed={isPicked} onClick={() => toggle(root.id)} className="flex w-full items-center gap-3 py-2.5 text-left">
                  <span aria-hidden="true" className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border-2 text-sm font-bold ${isPicked ? 'border-primary-600 bg-primary-600 text-white' : 'border-surface-400'}`}>{isPicked && '✓'}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block break-words text-sm font-bold text-surface-800 dark:text-surface-100">{root.name}</span>
                    <span className={`block ${MUTED}`}>{isKnown ? `Проверено: ${formatNature(getGraftNature(strain, root)) || 'разницы нет'}` : describePair(strain, root)}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </Card>

      <Card>
        <h2 className={TITLE}>Испытание</h2>
        <div className="mt-2 flex flex-wrap gap-2">
          {TRIALS.map(({ id, label }) => {
            const setup = createTrial(strain, id);
            const isActive = JSON.stringify(setup) === JSON.stringify(base);
            return <button key={id} type="button" aria-pressed={isActive} className={`chip ${isActive ? 'chip-active' : ''}`} onClick={() => setBase(setup)}>{label}</button>;
          })}
        </div>
        <p className={`mt-2 ${MUTED}`}>Условия: {describeTrial(strain, base)}.</p>
        <ul className="mt-3 space-y-2">
          {['Свои корни', ...roots.map((r) => `Корни: ${r.name}`)].map((name, i) => (
            <li key={name} className="flex items-center gap-2 text-sm text-surface-700 dark:text-surface-200"><PlantBadge index={i} /><b className="min-w-0 break-words">{name}</b></li>
          ))}
        </ul>
        {roots.length === 0 && <p className="mt-2 text-sm text-surface-700 dark:text-surface-200" role="status">Отметьте хотя бы один сорт для корней.</p>}
      </Card>

      <Button className="w-full" size="lg" disabled={roots.length === 0} onClick={() => onStart({ ...createGraftPlan(strain, roots), base })}>К опыту</Button>
    </div>
  );
};
