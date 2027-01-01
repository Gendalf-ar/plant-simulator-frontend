import { useEffect, useMemo, useState } from 'react';
import { findStrain } from '../../config/seeds/registry';
import { describeRun } from '../../data/labText';
import { mixOptions } from '../../data/patients';
import type { CureOption, Patient } from '../../data/patients';
import { useGameStore } from '../../store/gameStore';
import { getFrame, getIdealSetup, runLab } from '../../utils/lab';
import type { LabRun } from '../../utils/lab';
import { findGrown } from '../../utils/knowledge';
import { Button, Card } from '../UI';
import { GrownLine } from './GrownLine';
import { LabChart } from './LabChart';
import { RootsFigure } from '../Art/RootsFigure';
import { LabScene, ViewSwitch } from './LabScene';
import { PlantBadge } from './PlantBadge';
import { usePlayback } from './usePlayback';

const TEXT = 'text-sm text-surface-700 dark:text-surface-200';
const TITLE = 'font-semibold text-surface-800 dark:text-surface-100';
const OPTION = 'w-full rounded-xl border border-surface-200 bg-white px-3 py-3 text-left text-sm font-medium text-surface-800 disabled:opacity-50 dark:border-surface-600 dark:bg-surface-900 dark:text-surface-100';
const LINK = 'w-full py-2 text-sm text-surface-600 underline underline-offset-2 dark:text-surface-300';
const NAMES = ['С вашей помощью', 'Без помощи'];

interface ResultProps {
  patient: Patient;
  runs: LabRun[];
  cure: CureOption;
  isRight: boolean;
  onRetry: () => void;
  onBack: () => void;
  onNext?: () => void;
}

/** Что стало с растением после помощи и что было бы без неё */
const Result = ({ patient, runs, cure, isRight, onRetry, onBack, onNext }: ResultProps) => {
  const addRescued = useGameStore((s) => s.addRescued);
  const [isRoots, setIsRoots] = useState(false);
  const [grown] = useState(() => {
    const { labBook, labRescued, practice, labCases } = useGameStore.getState();
    const known = { labBook, practice, labCases };
    return findGrown({ ...known, labRescued }, { ...known, labRescued: [...new Set([...labRescued, patient.id])] });
  });
  const maxDay = Math.max(...runs.map((run) => run.days));
  const { day, isPlaying, isOver, isSeen, jump, toggle, skip } = usePlayback(maxDay, patient.day, true);
  const frames = runs.map((run) => getFrame(run, day));
  useEffect(() => {
    if (isSeen && isRight) addRescued(patient.id);
  }, [isSeen, isRight, addRescued, patient.id]);

  return (
    <>
      <Card>
        <h2 className={TITLE}>{cure.label}</h2>
        <div className="mt-3"><LabScene isRoots={isRoots} frames={frames} hours={frames.map(({ plant }) => plant.photoperiod ?? 16)} /></div>
        <ViewSwitch isRoots={isRoots} onChange={setIsRoots} />
        <ul className="mt-2 grid grid-cols-2 gap-2">
          {frames.map(({ plant }, i) => (
            <li key={i} className="flex flex-col items-center gap-1 text-center text-surface-700 dark:text-surface-200">
              <PlantBadge index={i} />
              <span className="text-xs font-semibold">{NAMES[i]}</span>
              <span className="text-[11px] tabular-nums text-surface-500 dark:text-surface-400">{plant.health <= 0 ? 'Погибло' : `Здоровье ${Math.round(plant.health)}%`}</span>
            </li>
          ))}
        </ul>
        <div className="mt-3 flex items-center justify-between text-sm tabular-nums text-surface-700 dark:text-surface-200">
          <span>День {Math.floor(day)} из {Math.round(maxDay)}</span>
          {!isOver && <button type="button" className="py-1 text-xs underline underline-offset-2" onClick={skip}>Сразу к итогу</button>}
        </div>
        <input type="range" min={patient.day} max={maxDay} step={(maxDay - patient.day) / 480} value={day} aria-label="День" aria-valuetext={`День ${Math.floor(day)}`} onChange={(e) => jump(Number(e.target.value))} className="h-11 w-full accent-primary-600" />
        <Button size="sm" className="w-full" onClick={toggle}>{isPlaying ? 'Пауза' : isOver ? 'Посмотреть ещё раз' : 'Дальше'}</Button>
      </Card>

      {isSeen && (
        <Card>
          <h2 className={TITLE} aria-live="polite">{isRight ? 'Растение спасено!' : 'Это не помогло'}</h2>
          <ul className="mt-2 space-y-2">
            {runs.map((run, i) => <li key={i} className={`flex gap-2 ${TEXT}`}><PlantBadge index={i} /><span className="min-w-0"><b>{NAMES[i]}.</b> {describeRun(run)}</span></li>)}
          </ul>
          {isRight ? (
            <div className="mt-3 border-t border-surface-200 pt-3 dark:border-surface-700">
              <p className={TEXT}>{patient.answer}</p>
              <p className={`mt-2 ${TITLE}`}>{patient.rule}</p>
              <GrownLine grown={grown} />
            </div>
          ) : <p className={`mt-3 ${TEXT}`}>Причина осталась. Подумайте, что поможет именно от неё, и попробуйте ещё раз: здесь время можно вернуть.</p>}
          <div className="mt-4 flex flex-col gap-2">
            {!isRight && <Button onClick={onRetry}>Попробовать иначе</Button>}
            {isRight && onNext && <Button onClick={onNext}>Следующее растение</Button>}
            <button type="button" className={LINK} onClick={onBack}>Ко всем больным</button>
          </div>
          <div className="mt-3"><LabChart runs={runs} maxDay={maxDay} day={day} onPick={jump} /></div>
        </Card>
      )}
    </>
  );
};

/** Больное растение: осмотр, диагноз, помощь */
export const Rescue = ({ patient, onBack, onNext }: { patient: Patient; onBack: () => void; onNext?: () => void }) => {
  const strain = findStrain(patient.strainId)!;
  const [opened, setOpened] = useState<number[]>([]);
  const [wrong, setWrong] = useState<number[]>([]);
  const [isDiagnosed, setIsDiagnosed] = useState(false);
  const [cure, setCure] = useState<{ item: CureOption; isRight: boolean } | null>(null);

  const [ideal, illness] = useMemo(() => [getIdealSetup(strain), { day: patient.since, setup: patient.setup }], [strain, patient]);
  const untreated = useMemo(() => runLab(strain, ideal, [illness]), [strain, ideal, illness]);
  const runs = useMemo(() => cure && [runLab(strain, ideal, [illness, { day: patient.day, setup: cure.item.setup ?? {}, act: cure.item.act }]), untreated], [cure, strain, ideal, illness, patient, untreated]);
  const frame = getFrame(untreated, patient.day);
  const causes = mixOptions(patient.causes, patient.id, 1);
  const cures = mixOptions(patient.cures, patient.id, 2);

  if (cure && runs) {
    return (
      <div className="space-y-4">
        <Result patient={patient} runs={runs} cure={cure.item} isRight={cure.isRight} onRetry={() => { setCure(null); window.scrollTo(0, 0); }} onBack={onBack} onNext={onNext} />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <Card>
        <p className={TEXT}>{patient.story}</p>
        <div className="mx-auto mt-3 w-48"><LabScene frames={[frame]} hours={[frame.plant.photoperiod ?? 16]} /></div>
        <p className="mt-1 text-center text-xs tabular-nums text-surface-500 dark:text-surface-400">{strain.name}, день {Math.round(patient.day)}. Здоровье {Math.round(frame.plant.health)}%</p>
        <h2 className={`mt-4 ${TITLE}`}>Осмотрите растение</h2>
        <ul className="mt-2 space-y-2">
          {patient.signs.map(({ place, text }, i) => (
            <li key={place}>
              {opened.includes(i)
                ? (
                  <div className={`rounded-xl bg-surface-100 px-3 py-2.5 dark:bg-surface-700 ${TEXT}`}>
                    <p><b>{place}.</b> {text}</p>
                    {place === 'Корни' && <RootsFigure plant={frame.plant} className="mx-auto mt-2 h-40 w-auto" />}
                  </div>
                )
                : <button type="button" className={OPTION} onClick={() => setOpened([...opened, i])}>{place}: посмотреть</button>}
            </li>
          ))}
        </ul>
      </Card>

      {opened.length > 0 && (
        <Card>
          <h2 className={TITLE}>Что случилось?</h2>
          {isDiagnosed ? <p className={`mt-2 ${TEXT}`}>✓ {patient.causes[0]}</p> : (
            <div className="mt-2 space-y-2">
              {causes.map(({ item, isRight }, i) => (
                <button key={item} type="button" disabled={wrong.includes(i)} className={OPTION} onClick={() => (isRight ? setIsDiagnosed(true) : setWrong([...wrong, i]))}>{item}</button>
              ))}
            </div>
          )}
          {!isDiagnosed && wrong.length > 0 && <p role="status" className="mt-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-900/40 dark:text-amber-100">Не похоже. {patient.hint}</p>}
        </Card>
      )}

      {isDiagnosed && (
        <Card>
          <h2 className={TITLE}>Верно. Чем поможем?</h2>
          <div className="mt-2 space-y-2">
            {cures.map((option) => <button key={option.item.label} type="button" className={OPTION} onClick={() => { setCure(option); window.scrollTo(0, 0); }}>{option.item.label}</button>)}
          </div>
        </Card>
      )}
    </div>
  );
};

