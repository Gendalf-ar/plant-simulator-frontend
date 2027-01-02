import { useState } from 'react';
import type { ReactNode } from 'react';
import { FEED_PRICE, findCitrus, TUBS } from '../../data/citrus';
import { useNotification } from '../../hooks/useNotification';
import { feedTree, harvestTree, moveTree, pruneTree, removeTree, repotTree, thinTree, waterTree } from '../../store/citrus';
import { useGameStore } from '../../store/gameStore';
import { countLeft, FOOD_FULL, getCrop, getPruneProblem, getRepotProblem, MAX_ORDER, WATER_LOW, WATER_WET } from '../../utils/citrus';
import type { CitrusPlace, CitrusTree, Thinning } from '../../utils/citrus';
import { count, describeEvent, describeTree, formatWeight, getTroubles } from '../../utils/citrusText';
import { Button, Card, Icon, ProgressBar } from '../UI';
import { CitrusScene } from './CitrusScene';

const PLACES: { id: CitrusPlace; name: string; text: string }[] = [
  { id: 'warm', name: 'Тёплая комната', text: 'Около 22 °C. Здесь дерево растёт, цветёт и наливает плоды.' },
  { id: 'cool', name: 'Прохладная веранда', text: 'Около 10 °C. Дерево отдыхает, пьёт меньше и почти не растёт.' },
];

const THINNING: { id: Thinning; name: string; text: string }[] = [
  { id: 'all', name: 'Оставить всю', text: 'Плодов больше, но они мельче, а дерево потом дольше отдыхает' },
  { id: 'half', name: 'Убрать лишнюю', text: 'Столько, сколько дерево легко прокормит' },
  { id: 'few', name: 'Оставить немного', text: 'Плоды крупнее и созреют раньше' },
];

const formatCoins = (n: number) => n.toLocaleString('ru-RU');

const Meter = ({ name, value, color, text }: { name: string; value: number; color: string; text: string }) => (
  <div>
    <p className="mb-1 flex justify-between gap-2 text-sm text-surface-700 dark:text-surface-200"><span>{name}</span><span>{text}</span></p>
    <ProgressBar value={value} color={color} />
  </div>
);

const Work = ({ title, problem, text, children }: { title: string; problem: string | null; text: string; children: ReactNode }) => (
  <div>
    <h3 className="font-semibold text-surface-800 dark:text-surface-100">{title}</h3>
    <p className="mt-0.5 mb-2 text-sm text-surface-600 dark:text-surface-300">{problem ?? text}</p>
    {children}
  </div>
);

/** Одно дерево: рисунок, уход и история */
export const TreeCard = ({ tree }: { tree: CitrusTree }) => {
  const purse = useGameStore((s) => s.profile.coins);
  const { success, error } = useNotification();
  const [isSure, setIsSure] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const kind = findCitrus(tree.kind);
  const { title, text } = describeTree(tree);
  const isWet = tree.water > WATER_WET;
  const tub = TUBS[tree.tub + 1];
  const repotProblem = getRepotProblem(tree);
  const pruneProblem = getPruneProblem(tree);
  const crop = tree.phase === 'ripe' ? getCrop(tree) : null;
  const log = [...tree.log].reverse();

  const pick = () => {
    const done = harvestTree(tree.id);
    if (done) success(`${count(done.fruits, kind.fruit)}, ${formatWeight(done.grams)}: +${formatCoins(done.coins)} монет`);
  };
  const run = (act: () => boolean, done: string) => (act() ? success(done) : error('Не хватает монет'));

  return (
    <div className="space-y-4">
      <Card className="!p-2">
        <CitrusScene tree={tree} />
        <div className="p-2">
          <h2 className="text-lg font-bold text-surface-800 dark:text-surface-100">{title}</h2>
          <p className="text-sm text-surface-600 dark:text-surface-300">{text}</p>
          {getTroubles(tree).map((t) => <p key={t} className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:bg-amber-900/30 dark:text-amber-100">{t}</p>)}
          {crop && <Button variant="reward" className="mt-3 w-full" onClick={pick}>Собрать и продать: +{formatCoins(crop.coins)} монет</Button>}
          {tree.phase === 'set' && (
            <div className="mt-3 space-y-2" role="group" aria-label="Сколько завязи оставить">
              {THINNING.map((v) => (
                <button key={v.id} type="button" aria-pressed={tree.thinning === v.id} onClick={() => thinTree(tree.id, v.id)}
                  className={`w-full rounded-xl border px-3 py-2 text-left ${tree.thinning === v.id ? 'border-green-500 bg-green-50 dark:bg-green-900/30' : 'border-surface-200 dark:border-surface-600'}`}>
                  <span className="flex justify-between gap-2 font-semibold text-surface-800 dark:text-surface-100"><span>{v.name}</span><span>{countLeft(tree, v.id)}</span></span>
                  <span className="block text-xs text-surface-600 dark:text-surface-300">{v.text}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </Card>

      <Card>
        <div className="space-y-3">
          <Meter name="Вода в земле" value={tree.water} color={tree.water < WATER_LOW ? 'bg-amber-500' : 'bg-blue-500'} text={`${Math.round(tree.water)}%`} />
          <Meter name="Питание" value={tree.food} color={tree.food < 20 ? 'bg-amber-500' : 'bg-green-500'} text={`${Math.round(tree.food)}%`} />
          <Meter name="Рост" value={tree.size * 100} color="bg-green-500" text={tree.size >= 1 ? 'взрослое' : tree.size >= TUBS[tree.tub].limit ? 'горшок стал тесным' : `${Math.floor(tree.size * 100)}%`} />
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <Button variant={isWet ? 'outline' : 'primary'} onClick={() => waterTree(tree.id)}>Полить</Button>
          <Button variant="secondary" disabled={tree.food > FOOD_FULL} onClick={() => run(() => feedTree(tree.id), 'Дерево подкормлено')}>Подкормить: {FEED_PRICE}</Button>
        </div>
        {isWet && <p className="mt-2 text-xs text-surface-500 dark:text-surface-400">Земля ещё влажная. Лишняя вода вредит корням.</p>}
      </Card>

      <Card>
        <h3 className="font-semibold text-surface-800 dark:text-surface-100">Где стоит</h3>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {PLACES.map((p) => (
            <button key={p.id} type="button" aria-pressed={tree.place === p.id} className={`chip !whitespace-normal ${tree.place === p.id ? 'chip-active' : ''}`} onClick={() => moveTree(tree.id, p.id)}>{p.name}</button>
          ))}
        </div>
        <p className="mt-2 text-sm text-surface-600 dark:text-surface-300">{PLACES.find((p) => p.id === tree.place)?.text}</p>
      </Card>

      <Card>
        <div className="space-y-4">
          <Work title="Обрезка" problem={pruneProblem} text="Дерево даст новые боковые ветки, и плодов станет больше.">
            {tree.order < MAX_ORDER && (
              <>
                <ProgressBar className="mb-2" value={tree.shoots * 100} color="bg-green-500" />
                <Button size="sm" variant="secondary" disabled={!!pruneProblem} onClick={() => pruneTree(tree.id) && success('Крона станет гуще')}>Обрезать верхушки</Button>
              </>
            )}
          </Work>
          <Work title="Пересадка" problem={repotProblem} text={tub ? `Сейчас горшок ${TUBS[tree.tub].liters} л. В кадке ${tub.liters} л дерево сможет расти дальше. День оно будет привыкать.` : ''}>
            {tub && <Button size="sm" variant="secondary" disabled={!!repotProblem || purse < tub.price} onClick={() => run(() => repotTree(tree.id), `Новая кадка: ${tub.liters} л`)}>Кадка {tub.liters} л: {formatCoins(tub.price)} монет</Button>}
          </Work>
        </div>
      </Card>

      <Card>
        <h3 className="font-semibold text-surface-800 dark:text-surface-100">История дерева</h3>
        {tree.harvests > 0 && <p className="mt-1 text-sm text-surface-600 dark:text-surface-300">Урожаев: {tree.harvests}, всего {count(tree.totalFruits, kind.fruit)}</p>}
        <ul className="mt-2 space-y-1.5 text-sm text-surface-700 dark:text-surface-200">
          {(showAll ? log : log.slice(0, 5)).map((e, i) => (
            <li key={`${e.at}-${e.kind}-${i}`} className="flex gap-3">
              <span className="w-14 shrink-0 text-surface-500 dark:text-surface-400">{new Date(e.at).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' })}</span>
              <span className="min-w-0">{describeEvent(e, tree)}</span>
            </li>
          ))}
        </ul>
        {log.length > 5 && <Button size="sm" variant="outline" className="mt-3" onClick={() => setShowAll(!showAll)}>{showAll ? 'Свернуть' : 'Вся история'}</Button>}
      </Card>

      <Button variant="outline" size="sm" className="w-full" onClick={() => (isSure ? removeTree(tree.id) : setIsSure(true))}>
        <Icon name="action.remove" size="sm" /> {isSure ? 'Точно? Дерево не вернуть' : 'Убрать дерево'}
      </Button>
    </div>
  );
};
