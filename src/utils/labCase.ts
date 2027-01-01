import { findStrain } from '../config/seeds/registry';
import { describeRun } from '../data/labText';
import { MAX_STARS } from '../data/labCases';
import type { LabCase } from '../data/labCases';
import type { CaseResult } from '../store/lab';
import { getIdealSetup, runLab } from './lab';
import type { LabRun } from './lab';

/** Урожая всё равно не будет: смотреть на замерший куст дольше незачем */
const STUCK_SHARE = 1.25;

/** Жизнь растения из дела. without – запись дневника, которой не было */
export const runCase = ({ strainId, diary }: LabCase, without?: number): LabRun => {
  const strain = findStrain(strainId)!;
  const ideal = getIdealSetup(strain);
  const run = runLab(strain, ideal, diary.filter((_, i) => i !== without));
  if (run.outcome !== 'stuck') return run;
  const days = Math.min(run.days, runLab(strain, ideal).days * STUCK_SHARE);
  return { ...run, days, frames: run.frames.filter((frame) => frame.day <= days) };
};

/** Чем всё кончилось. Причину гибели не называем: её ищет игрок */
export const describeFate = (run: LabRun): string =>
  run.outcome === 'ripe' ? describeRun(run) : run.outcome === 'dead' ? `Погибло на ${Math.max(1, Math.round(run.days))}-й день.` : 'Урожая так и не дождались.';

/** Три звезды – причина найдена с первого раза */
export const getCaseStars = ({ wrong }: CaseResult): number => Math.max(1, MAX_STARS - wrong.length);
