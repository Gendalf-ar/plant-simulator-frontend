import { useState } from 'react';
import { Link } from 'react-router-dom';
import { findStrain } from '../../config/seeds/registry';
import type { CloneLine } from '../../store/clones';
import { MAX_CUTTINGS, MAX_LINES } from '../../store/clones';
import { useGameStore } from '../../store/gameStore';
import { usePlantStore } from '../../store/plantStore';
import { describeNature } from '../../utils/nature';
import { findPot } from '../../utils/pots';
import { findSystem } from '../../utils/hydro';
import { EQUIPMENT_SHOP } from '../../config/equipment';
import { StrainPicture } from '../Art/StrainPicture';
import { NatureTraits } from '../Plant/NatureTraits';
import { Button, Card } from '../UI';

const History = ({ log }: Pick<CloneLine, 'log'>) => {
  if (!log) return <p className="text-xs text-surface-500 dark:text-surface-400">Урожаев пока не было. Здесь появится история этого растения.</p>;
  const { quality, potId, boxId } = log.best;
  const place = [EQUIPMENT_SHOP.boxes.find((b) => b.id === boxId)?.name, (findSystem(potId) ?? findPot(potId))?.name].filter(Boolean).join(', ');
  return (
    <div className="text-sm">
      <p>Урожаев: <b>{log.harvests}</b>, качество в среднем <b>{Math.round(log.quality / log.harvests)}%</b>.</p>
      <p>Лучшее: <b>{Math.round(quality)}%</b>{place && <span className="text-surface-600 dark:text-surface-300"> ({place})</span>}</p>
    </div>
  );
};

const Line = ({ line }: { line: CloneLine }) => {
  const { renameLine, deleteLine } = useGameStore.getState();
  const growing = usePlantStore((s) => [...s.plants, ...s.parked].filter((p) => p.lineId === line.id).length);
  const [isOpen, setIsOpen] = useState(false);
  const [name, setName] = useState(line.name);

  const handleRename = () => {
    if (name.trim()) renameLine(line.id, name);
    else setName(line.name);
  };
  const handleDelete = () => {
    const hasMore = line.cuttings > 0 || growing > 0;
    if (!hasMore || window.confirm(`Удалить «${line.name}» из питомника${line.cuttings ? ' вместе с черенками' : ''}? Вернуть нельзя.`)) deleteLine(line.id);
  };

  return (
    <li className="py-3 first:pt-0 last:pb-0">
      <button type="button" aria-expanded={isOpen} onClick={() => setIsOpen(!isOpen)} className="flex w-full items-center gap-3 text-left">
        <span className="tile h-12 w-12 shrink-0"><StrainPicture strainId={line.strainId} className="h-10 w-10" /></span>
        <span className="min-w-0 flex-1">
          <span className="block break-words font-bold leading-tight">{line.name}</span>
          <span className="block text-xs text-surface-500 dark:text-surface-400">
            {describeNature(line.nature)}, черенков: {line.cuttings} из {MAX_CUTTINGS}{growing > 0 && `, растёт: ${growing}`}
          </span>
        </span>
        <span aria-hidden="true" className={`text-surface-400 transition-transform ${isOpen ? 'rotate-90' : ''}`}>›</span>
      </button>
      {isOpen && (
        <div className="mt-3 space-y-3">
          <p className="text-sm">Сорт: {findStrain(line.strainId)?.name}</p>
          <NatureTraits nature={line.nature} />
          <History log={line.log} />
          <label className="block text-sm">
            Название
            <input type="text" value={name} maxLength={30} onChange={(e) => setName(e.target.value)} onBlur={handleRename} className="field mt-1 w-full" />
          </label>
          <p className="text-xs text-surface-500 dark:text-surface-400">{line.cuttings > 0 ? 'Черенок сажают в саду вместо семени. Он хранится сколько угодно.' : growing > 0 ? 'Черенков нет. Возьмите новый с куста, который растёт в саду.' : 'Не осталось ни черенков, ни кустов, взять новый не с чего.'}</p>
          <Link to={`/lab?own=1&clone=${line.id}`} className="btn w-full rounded-xl px-3 py-2 text-xs">Проверить в лаборатории</Link>
          <Button size="sm" variant="outline" className="w-full" onClick={handleDelete}>Удалить из питомника</Button>
        </div>
      )}
    </li>
  );
};

/** Питомник: растения, которые игрок сохранил черенками */
export const Nursery = () => {
  const clones = useGameStore((s) => s.clones);
  const shown = clones.filter((c) => findStrain(c.strainId));
  return (
    <Card className="text-surface-800 dark:text-surface-100">
      <h2 className="flex justify-between gap-2 font-semibold">Питомник <span className="text-sm font-normal text-surface-500 dark:text-surface-400">{shown.length} из {MAX_LINES}</span></h2>
      {shown.length === 0
        ? <p className="mt-1 text-sm text-surface-500 dark:text-surface-400">Пока пусто. Если в саду вырос удачный куст, возьмите с него черенок: из него вырастет точно такое же растение.</p>
        : <ul className="mt-3 divide-y divide-surface-200 dark:divide-surface-700">{shown.map((line) => <Line key={line.id} line={line} />)}</ul>}
    </Card>
  );
};
