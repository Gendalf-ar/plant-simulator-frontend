import { useEffect, useId, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';

export interface SelectOption<T extends string | number> {
  value: T;
  label: string;
}

interface SelectProps<T extends string | number> {
  /** Что выбирают: заголовок окна со списком */
  label: string;
  value: T;
  options: SelectOption<T>[];
  disabled?: boolean;
  className?: string;
  onChange: (value: T) => void;
}

const MOVES: Record<string, number> = { ArrowDown: 1, ArrowUp: -1, Home: -Infinity, End: Infinity };

/** Выбор из списка. Обычный <select> не годится: его окно рисует Telegram, и на части телефонов оно не открывается */
export const Select = <T extends string | number>({ label, value, options, disabled, className = '', onChange }: SelectProps<T>) => {
  const [isOpen, setIsOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const current = options.find((o) => o.value === value);

  // Длинный список сразу открывается на выбранном
  useEffect(() => {
    if (!isOpen) return;
    const list = listRef.current;
    const option = list?.querySelector<HTMLElement>('[aria-selected="true"]') ?? list?.querySelector<HTMLElement>('[role="option"]');
    option?.scrollIntoView({ block: 'center' });
    option?.focus({ preventScroll: true });
  }, [isOpen]);

  const close = () => {
    setIsOpen(false);
    buttonRef.current?.focus({ preventScroll: true });
  };
  const choose = (next: T) => {
    close();
    if (next !== value) onChange(next);
  };
  const handleKey = (event: KeyboardEvent) => {
    // Окно под списком не должно закрыться вместе с ним
    event.stopPropagation();
    if (event.key === 'Escape') return close();
    if (event.key === 'Tab') return event.preventDefault();
    const move = MOVES[event.key];
    if (!move) return;
    event.preventDefault();
    const items = [...(listRef.current?.querySelectorAll<HTMLElement>('[role="option"]') ?? [])];
    const index = items.indexOf(document.activeElement as HTMLElement) + move;
    items[Math.min(items.length - 1, Math.max(0, index))]?.focus();
  };

  return (
    <>
      <button ref={buttonRef} type="button" disabled={disabled} aria-haspopup="listbox" aria-expanded={isOpen} aria-label={`${label}: ${current?.label ?? 'не выбрано'}`}
        className={`field !flex items-center justify-between gap-2 text-left disabled:opacity-60 ${className}`} onClick={() => setIsOpen(true)}>
        <span className="min-w-0 truncate">{current?.label ?? 'Выберите'}</span>
        <svg viewBox="0 0 12 8" className="h-2 w-3 shrink-0" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M1 1.5 6 6.5 11 1.5" /></svg>
      </button>
      {isOpen && createPortal(
        <div className="fixed inset-0 z-[70] flex items-end justify-center bg-black/60 sm:items-center" role="dialog" aria-modal="true" aria-labelledby={titleId} onKeyDown={handleKey}
          onClick={(e) => { e.stopPropagation(); if (e.target === e.currentTarget) close(); }}>
          <div className="flex max-h-[75%] w-full max-w-md flex-col rounded-t-2xl bg-white pb-[env(safe-area-inset-bottom)] text-surface-800 shadow-2xl sm:rounded-2xl dark:bg-surface-800 dark:text-surface-100">
            <div className="flex items-center justify-between gap-3 border-b border-surface-100 py-2 pl-5 pr-2 dark:border-surface-700">
              <h2 id={titleId} className="font-bold">{label}</h2>
              <button type="button" className="min-h-11 px-3 text-sm font-medium text-primary-700 dark:text-primary-300" onClick={close}>Закрыть</button>
            </div>
            <div ref={listRef} role="listbox" aria-labelledby={titleId} className="overflow-y-auto overscroll-contain p-2">
              {options.map((option) => (
                <button key={option.value} type="button" role="option" aria-selected={option.value === value} onClick={() => choose(option.value)}
                  className={`flex min-h-12 w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left text-base ${option.value === value ? 'bg-primary-100 font-bold text-primary-800 dark:bg-primary-900 dark:text-primary-100' : ''}`}>
                  <span className="min-w-0 break-words">{option.label}</span>
                  {option.value === value && <span aria-hidden="true">✓</span>}
                </button>
              ))}
            </div>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
};
