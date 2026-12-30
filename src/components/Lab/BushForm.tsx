import { useState } from 'react';
import { Link } from 'react-router-dom';
import { findStrain } from '../../config/seeds/registry';
import { createTrial, describeBush, describeTrial, TRIALS } from '../../data/labBush';
import { getFactors, PLANT_NAMES } from '../../data/labText';
import type { CloneLine } from '../../store/clones';
import { useGameStore } from '../../store/gameStore';
import { createBushPlan, getOrdinaryBush } from '../../utils/labPlan';
import { Button, Card } from '../UI';
import { Slider } from '../UI/Slider';
import type { ExperimentPlan } from './Experiment';
import { ModeSwitch } from './ModeSwitch';
import type { LabMode } from './ModeSwitch';
import { PlantBadge } from './PlantBadge';

const TITLE = 'font-semibold text-surface-800 dark:text-surface-100';
const MUTED = 'text-xs text-surface-500 dark:text-surface-400';
/** Вместе с обычным растением получается три: больше на экран телефона не помещается */
const MAX_PICKED = 2;

interface BushFormProps {
  plan: ExperimentPlan;
  onStart: (plan: ExperimentPlan) => void;
  onSwitch: (mode: LabMode, strainId: string) => void;
}

/** Клоны из питомника против обычного растения в одинаковых условиях */
export const BushForm = ({ plan: first, onStart, onSwitch }: BushFormProps) => {
  const clones = useGameStore((s) => s.clones).filter((c) => findStrain(c.strainId));
  const [strain, setStrain] = useState(first.strain);
  const [base, setBase] = useState(first.base);
  // Клонов узнаём по характеру: имя после опыта могли поменять
  const [picked, setPicked] = useState<string[]>(() => {
    const same = clones.filter((c) => c.strainId === first.strain.id);
    return (first.bushes ?? []).map((b) => same.find((c) => JSON.stringify(c.nature) === JSON.stringify(b.nature) && c.name === b.name)?.id).filter((id) => id !== undefined);
  });

  const toggle = ({ id, strainId }: CloneLine) => {
    if (strainId !== strain.id) {
      // Условия у каждого сорта свои, а сравнивать разные сорта нечестно
      const next = findStrain(strainId)!;
      setStrain(next);
      setBase(createTrial(next, 'good'));
      setPicked([id]);
    } else setPicked(picked.includes(id) ? picked.filter((p) => p !== id) : [...picked, id].slice(-MAX_PICKED));
  };
  const bushes = [getOrdinaryBush(strain), ...picked.flatMap((id) => clones.find((c) => c.id === id) ?? []).map(({ name, nature }) => ({ name, nature }))];

  return (
    <div className="space-y-4">
      <ModeSwitch mode="bushes" onSwitch={(mode) => onSwitch(mode, strain.id)} />

      {clones.length === 0 ? (
        <Card>
          <h2 className={TITLE}>В питомнике пока пусто</h2>
          <p className="mt-1 text-sm text-surface-700 dark:text-surface-200">Возьмите в саду черенок с понравившегося куста. Здесь вы узнаете, как этот куст переносит жару, холод, редкий полив и нехватку удобрений.</p>
          <Link to="/" className="btn mt-3 w-full rounded-2xl px-4 py-2.5 text-sm">В сад</Link>
        </Card>
      ) : (
        <>
          <Card>
            <h2 className={TITLE}>Кого проверяем</h2>
            <p className={`mt-1 ${MUTED}`}>До двух клонов одного сорта. Черенки не тратятся.</p>
            <ul className="mt-2">
              {clones.map((line) => {
                const isPicked = picked.includes(line.id);
                return (
                  <li key={line.id} className="border-b border-surface-100 last:border-0 dark:border-surface-700">
                    <button type="button" aria-pressed={isPicked} onClick={() => toggle(line)} className="flex w-full items-center gap-3 py-2.5 text-left">
                      <span aria-hidden="true" className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border-2 text-sm font-bold ${isPicked ? 'border-primary-600 bg-primary-600 text-white' : 'border-surface-400'}`}>{isPicked && '✓'}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block break-words text-sm font-bold text-surface-800 dark:text-surface-100">{line.name}</span>
                        <span className={`block ${MUTED}`}>{describeBush(line)}</span>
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
            <p className={`mt-2 min-h-[2rem] ${MUTED}`}>Условия: {describeTrial(strain, base)}.</p>
            <details className="mt-1">
              <summary className="cursor-pointer py-1 text-sm font-semibold text-surface-800 dark:text-surface-100">Настроить самому</summary>
              <div className="mt-2 space-y-3">
                {getFactors(strain).filter((f) => !f.isEvent).map((f) => (
                  <Slider key={f.key} label={f.label} text={f.format(base[f.key])} value={base[f.key]} min={f.min} max={f.max} step={f.step} onChange={(v) => setBase({ ...base, [f.key]: v })} />
                ))}
              </div>
            </details>
          </Card>

          <Card>
            <h2 className={TITLE}>Кто участвует</h2>
            <ul className="mt-2 space-y-2">
              {bushes.map((bush, i) => (
                <li key={PLANT_NAMES[i]} className="flex items-start gap-2 text-sm text-surface-700 dark:text-surface-200">
                  <PlantBadge index={i} />
                  <span className="min-w-0 flex-1 break-words"><b>{bush.name}</b><span className={`block ${MUTED}`}>{describeBush(bush)}</span></span>
                </li>
              ))}
            </ul>
            {picked.length === 0 && <p className="mt-2 text-sm text-surface-700 dark:text-surface-200" role="status">Отметьте хотя бы одного клона.</p>}
          </Card>

          <Button className="w-full" size="lg" disabled={picked.length === 0} onClick={() => onStart({ ...createBushPlan(strain, bushes), base })}>К опыту</Button>
        </>
      )}
    </div>
  );
};
