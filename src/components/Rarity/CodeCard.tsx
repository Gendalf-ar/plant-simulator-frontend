import { useState } from 'react';
import type { FormEvent } from 'react';
import { BETA_CODE } from '../../api/rarityApi';
import type { CodeAnswer } from '../../api/rarityApi';
import { useNotification } from '../../hooks/useNotification';
import { useRarityStore } from '../../store/rarityStore';
import { Button } from '../UI/Button';
import { Card } from '../UI/Card';

const REFUSALS: Record<Exclude<CodeAnswer['result'], 'ok'>, string> = {
  unknown: 'Такого кода нет. Проверьте буквы и цифры',
  used: 'Этот код уже использован',
  owned: 'Такая вещь у вас уже есть. Код не потрачен, его можно отдать другу',
  wait: 'Слишком много ошибок. Попробуйте через час',
};

/** Ввод подарочного кода */
export const CodeCard = () => {
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const { success, error } = useNotification();
  const enterCode = useRarityStore((s) => s.enterCode);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!code.trim()) return;
    setBusy(true);
    const answer = await enterCode(code);
    setBusy(false);
    if (!answer) return error('Нет связи с сервером, попробуйте позже');
    if (answer.result === 'owned' && answer.itemId === BETA_CODE) return error('Бета-режим у вас уже есть, он в профиле. Код не потрачен');
    if (answer.result !== 'ok') return error(REFUSALS[answer.result]);
    setCode('');
    if (answer.itemId === BETA_CODE) success('Код принят! Нажмите «Начать проверку»');
    // О вещи скажет useDeliveries, когда положит её в сад
    if (answer.tokens) success(`Код принят, жетонов: +${answer.tokens}`);
  };

  return (
    <Card>
      <form onSubmit={handleSubmit}>
        <label htmlFor="gift-code" className="font-semibold text-surface-800 dark:text-surface-100">Подарочный код</label>
        <div className="mt-2 flex gap-2">
          <input
            id="gift-code" className="field !mt-0 min-w-0 flex-1 uppercase tracking-widest" maxLength={20} autoComplete="off" autoCapitalize="characters" spellCheck={false}
            value={code} onChange={(e) => setCode(e.target.value)}
          />
          <Button type="submit" disabled={busy || !code.trim()}>Ввести</Button>
        </div>
        <p className="mt-2 text-xs text-surface-500 dark:text-surface-400">Коды получают за хорошие идеи и найденные ошибки. Сюда же вводят код бета-тестера.</p>
      </form>
    </Card>
  );
};
