import { useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useUIStore } from '../store/uiStore';
import type { Section } from '../store/uiStore';
import { getRowId } from '../utils/settingsLink';
import type { SettingsRow } from '../utils/settingsLink';

/** Ждём, пока строка раскроется: иначе прокрутка промахнётся */
const OPEN_MS = 350;

/** Открывает и показывает строку, по прибору которой нажали в саду */
export const useSettingsRow = () => {
  const row = useSearchParams()[0].get('row') as SettingsRow | null;
  const openSection = useUIStore((s) => s.openSection);
  useEffect(() => {
    if (!row) return;
    if (row !== 'filter' && row !== 'ventilation') openSection(row as Section);
    const timer = setTimeout(() => {
      const target = document.getElementById(getRowId(row));
      const isCalm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      target?.scrollIntoView({ behavior: isCalm ? 'auto' : 'smooth', block: 'start' });
      target?.animate([{ boxShadow: '0 0 0 4px #f5b93b' }, { boxShadow: '0 0 0 4px #f5b93b', offset: 0.7 }, { boxShadow: '0 0 0 4px transparent' }], { duration: 2200 });
    }, OPEN_MS);
    return () => clearTimeout(timer);
  }, [row, openSection]);
};
