import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { findStrain } from '../../config/seeds/registry';
import { DISCOVERIES, PAGES } from '../../data/labBook';
import { createBookPlan } from '../../utils/labPlan';
import { getBookStatus, LAB_RANKS } from '../../utils/labStudy';
import type { LabBook } from '../../utils/labStudy';
import { Button, Card } from '../UI';
import { ScentBook } from '../Scent/ScentBook';
import { KnowledgeCard } from './KnowledgeCard';
import type { ExperimentPlan } from './Experiment';

const TITLE = 'font-semibold text-surface-800 dark:text-surface-100';
const MUTED = 'text-xs text-surface-500 dark:text-surface-400';
const TEXT = 'text-sm text-surface-700 dark:text-surface-200';

const getName = (id: string) => findStrain(id)?.name ?? 'удалённый сорт';

/** Книга открытий: что игрок узнал из своих опытов, что проверил прогнозом и что ещё неизвестно */
export const Book = ({ book, onStart }: { book: LabBook; onStart: (plan: ExperimentPlan) => void }) => {
  const top = useRef<HTMLDivElement>(null);
  const knowledge = useRef<HTMLDivElement>(null);
  const { state } = useLocation();
  // Пришли по ссылке на книгу: она ниже опытов, и её не должно быть нужно искать
  useEffect(() => {
    if (state?.toBook) top.current?.scrollIntoView();
    if (state?.toKnowledge) knowledge.current?.scrollIntoView();
  }, [state]);
  const { opened, proved, rank, next } = getBookStatus(book);
  const missing = next && [next.opened > opened && `открыть ещё ${next.opened - opened}`, next.proved > proved && `проверить ещё ${next.proved - proved}`].filter(Boolean).join(' и ');
  return (
    <div ref={top} className="scroll-mt-4 space-y-4">
      <Card>
        <div className="flex items-baseline justify-between gap-3">
          <h2 className={TITLE}>Книга открытий</h2>
          <span className={`tabular-nums ${MUTED}`}>{opened} из {DISCOVERIES.length}</span>
        </div>
        <p className={`mt-1 ${TEXT}`}>Сюда попадает всё, что показали ваши опыты. Увидели закон – он открыт. Предсказали его на другом сорте – он проверен.</p>
        <ol className="mt-3 grid grid-cols-[auto_auto_auto] gap-1.5 text-center">
          {LAB_RANKS.map((r) => {
            const isReached = !!rank && LAB_RANKS.indexOf(r) <= LAB_RANKS.indexOf(rank);
            return (
              <li key={r.name} className={`rounded-xl px-0.5 py-2 text-[11px] ${isReached ? 'bg-primary-600 font-bold text-white' : 'bg-surface-100 text-surface-700 dark:bg-surface-700 dark:text-surface-200'}`}>
                {r.name}{isReached && <span className="sr-only">, получено</span>}
              </li>
            );
          })}
        </ol>
        <p className={`mt-2 ${MUTED}`}>{next ? `До звания «${next.name}»: ${missing}.` : 'Все звания получены.'} Проверено законов: {proved}.{book.total > 0 && ` Сбылось прогнозов: ${book.right} из ${book.total}.`}</p>
      </Card>

      <div ref={knowledge} className="scroll-mt-4"><KnowledgeCard book={book} /></div>

      <ScentBook />

      {PAGES.map((page) => {
        const items = DISCOVERIES.filter((d) => d.page === page);
        return (
          <Card key={page}>
            <div className="flex items-baseline justify-between gap-3">
              <h2 className={TITLE}>{page}</h2>
              <span className={`tabular-nums ${MUTED}`}>{items.filter((d) => book.laws[d.id]).length} из {items.length}</span>
            </div>
            <ul className="mt-1">
              {items.map((d) => {
                const [seen, proof] = book.laws[d.id] ?? [];
                return (
                  <li key={d.id} className="border-b border-surface-100 last:border-0 dark:border-surface-700">
                    <details>
                      <summary className="flex cursor-pointer list-none items-center gap-3 py-3 [&::-webkit-details-marker]:hidden">
                        <span aria-hidden="true" className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold ${proof ? 'bg-primary-600 text-white' : seen ? 'bg-primary-100 text-primary-900 dark:bg-primary-900/60 dark:text-primary-100' : 'bg-surface-100 text-surface-700 dark:bg-surface-600 dark:text-surface-100'}`}>{proof ? '✓' : seen ? '!' : '?'}</span>
                        <span className="min-w-0 flex-1">
                          <span className={`block text-sm ${seen ? 'font-bold' : 'font-medium'} text-surface-800 dark:text-surface-100`}>{seen ? d.law : d.question}</span>
                          <span className={`block ${MUTED}`}>{proof ? 'Проверен' : seen ? 'Открыт, ждёт проверки' : 'Пока неизвестно'}</span>
                        </span>
                      </summary>
                      <div className="pb-3 pl-11">
                        <p className={TEXT}>{seen ? d.use : d.hint}</p>
                        {seen && <p className={`mt-1 ${MUTED}`}>Увидели на сорте {getName(seen)}.{proof ? ` Предсказали на сорте ${getName(proof)}.` : ` Чтобы проверить, поставьте опыт на другом сорте и угадайте, какое растение ${d.isScent ? 'пахнет сильнее' : 'лучшее'}.`}</p>}
                        {!proof && <Button size="sm" variant="outline" className="mt-2" onClick={() => onStart(createBookPlan(d, seen))}>{seen ? 'Проверить' : 'Поставить опыт'}</Button>}
                      </div>
                    </details>
                  </li>
                );
              })}
            </ul>
          </Card>
        );
      })}
    </div>
  );
};
