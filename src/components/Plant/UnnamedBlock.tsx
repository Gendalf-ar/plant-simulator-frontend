import { useState } from 'react';
import { findStrain } from '../../config/seeds/registry';
import { isUnnamed } from '../../config/seeds/unnamed';
import { useNotification } from '../../hooks/useNotification';
import { usePlantStore } from '../../store/plantStore';
import type { PlantState } from '../../types/plant';
import { isDead } from '../../utils/flooding';
import { getClues, getNameOptions, getSeenClues } from '../../utils/unnamed';
import { Button } from '../UI';

const ROW = 'flex justify-between gap-3 text-xs';
const MUTED = 'text-surface-500 dark:text-surface-400';
const LABELS = { habit: 'Куст', pace: 'Растёт', type: 'Цветение', color: 'Цвет', form: 'Форма', aroma: 'Запах' };

/** Неизвестный сорт: приметы растения и похожие названия. Ответить можно один раз */
export const UnnamedBlock = ({ plant }: { plant: PlantState }) => {
  const nameStrain = usePlantStore((s) => s.nameStrain);
  const { success, warning } = useNotification();
  const [openId, setOpenId] = useState<string | null>(null);
  const [isSure, setIsSure] = useState(false);
  const strain = findStrain(plant.strainId);
  if (!strain || !isUnnamed(plant.strainId) || isDead(plant)) return null;

  const clues = getSeenClues(plant, strain);
  const hidden = clues.filter((c) => c.text === null).length;
  const isYoung = plant.stage === 'seed' || plant.stage === 'sprout';
  const answer = (id: string | null) => {
    const isRight = nameStrain(plant.plantId, id);
    if (isRight) success(`Верно, это «${findStrain(id)?.name}»! Семя этого сорта и жетон ваши`);
    else if (id) warning('Не угадали. Настоящее имя узнаете, когда соберёте урожай');
  };

  return (
    <section className="rounded-xl bg-amber-50 p-3 text-sm text-surface-800 dark:bg-surface-700 dark:text-surface-100">
      <h3 className="font-bold">Что за сорт?</h3>
      <dl className="mt-2 space-y-1">
        {clues.map(({ id, label, text, wait }) => (
          <div key={id} className={ROW}><dt className={MUTED}>{label}</dt><dd className={`text-right ${text ? 'font-bold' : MUTED}`}>{text ?? wait}</dd></div>
        ))}
      </dl>

      {plant.guessed ? <p className="mt-2 text-xs">{plant.guessed === 'none' ? 'Имя узнаете, когда соберёте урожай.' : `Это не «${findStrain(plant.guessed)?.name}». Настоящее имя узнаете, когда соберёте урожай.`}</p>
        : isYoung ? <p className={`mt-2 text-xs ${MUTED}`}>Пока рано гадать. Дайте растению подрасти.</p> : (
          <>
            <p className="mt-3 font-bold">Сравните с похожими</p>
            <p className={`text-xs ${MUTED}`}>{hidden > 0 ? 'Ответ один. Можно подождать: примет станет больше.' : 'Все приметы на виду. Ответ один.'}</p>
            <ul className="mt-2 space-y-1.5">
              {getNameOptions(plant.plantId, plant.strainId!).map((option) => {
                const isOpen = openId === option.id;
                return (
                  <li key={option.id} className={`rounded-lg border-2 bg-white dark:bg-surface-800 ${isOpen ? 'border-primary-500' : 'border-surface-200 dark:border-surface-600'}`}>
                    <button type="button" aria-expanded={isOpen} onClick={() => { setOpenId(isOpen ? null : option.id); setIsSure(false); }} className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left font-bold">
                      <span className="min-w-0 break-words">{option.name}</span><span aria-hidden="true">{isOpen ? '−' : '+'}</span>
                    </button>
                    {isOpen && (
                      <div className="px-3 pb-3">
                        <dl className="space-y-1">
                          {getClues(option).map(({ id, text }) => <div key={id} className={ROW}><dt className={MUTED}>{LABELS[id]}</dt><dd className="text-right font-bold">{text}</dd></div>)}
                        </dl>
                        <Button size="sm" variant="success" className="mt-2 w-full" onClick={() => (isSure ? answer(option.id) : setIsSure(true))}>{isSure ? 'Точно? Ответ один' : 'Это он'}</Button>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
            {!isYoung && hidden === 0 && <button type="button" onClick={() => answer(null)} className="mt-2 w-full py-1 text-center text-xs underline">Не знаю, пусть назовут при сборе</button>}
          </>
        )}
    </section>
  );
};
