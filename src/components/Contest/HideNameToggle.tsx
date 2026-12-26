import { useState } from 'react';
import { useNotification } from '../../hooks/useNotification';
import { useContestStore } from '../../store/contestStore';

/** Показывать ли имя из Telegram в таблице турнира */
export const HideNameToggle = () => {
  const { info, setHidden } = useContestStore();
  const { error } = useNotification();
  const [saving, setSaving] = useState(false);
  if (!info) return null;

  const handleChange = async (hidden: boolean) => {
    setSaving(true);
    if (!(await setHidden(hidden))) error('Нет связи с сервером, попробуйте позже');
    setSaving(false);
  };
  return (
    <label className="flex items-center gap-3 min-h-11 text-sm text-surface-700 dark:text-surface-200 cursor-pointer">
      <input type="checkbox" className="w-5 h-5 shrink-0 accent-primary-600" checked={info.isHidden} disabled={saving} onChange={(e) => void handleChange(e.target.checked)} />
      Скрыть моё имя в таблице турнира
    </label>
  );
};
