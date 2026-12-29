import type { AdSchedule } from '../../api/adsApi';
import { Card } from '../UI/Card';

const PAUSES = [5, 10, 15, 20, 30, 45, 60, 120, 180, 360, 720, 1440];
const LIMITS = [1, 2, 3, 4, 5, 7, 10, 15, 20];

const describePause = (minutes: number) => (minutes === 1440 ? 'Раз в сутки' : minutes < 60 ? `Раз в ${minutes} минут` : minutes === 60 ? 'Раз в час' : `Раз в ${minutes / 60} ${minutes < 300 ? 'часа' : 'часов'}`);
const describeLimit = (times: number) => `${times} ${times > 1 && times < 5 ? 'раза' : 'раз'} в день`;

interface ScheduleCardProps {
  schedule: AdSchedule;
  busy: boolean;
  onChange: (schedule: AdSchedule) => void;
}

/** Частота показа рекламы. Выбор сохраняется сразу */
export const ScheduleCard = ({ schedule, busy, onChange }: ScheduleCardProps) => (
  <Card>
    <h2 className="font-semibold text-surface-800 dark:text-surface-100">Как часто показывать</h2>
    <label className="block mt-3 text-sm font-medium text-surface-700 dark:text-surface-200">
      Игрок видит рекламу не чаще
      <select className="field" disabled={busy} value={schedule.pauseMinutes} onChange={(e) => onChange({ ...schedule, pauseMinutes: Number(e.target.value) })}>
        {PAUSES.map((minutes) => <option key={minutes} value={minutes}>{describePause(minutes)}</option>)}
      </select>
    </label>
    <label className="block mt-3 text-sm font-medium text-surface-700 dark:text-surface-200">
      Одно объявление – не больше
      <select className="field" disabled={busy} value={schedule.dailyLimit} onChange={(e) => onChange({ ...schedule, dailyLimit: Number(e.target.value) })}>
        {LIMITS.map((times) => <option key={times} value={times}>{describeLimit(times)}</option>)}
      </select>
    </label>
    <p className="text-xs text-surface-500 dark:text-surface-400 mt-2">
      Действует на все объявления. Кто сейчас в игре, получит новую частоту при следующем показе или входе.
    </p>
  </Card>
);
