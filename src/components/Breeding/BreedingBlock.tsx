import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BREEDING_LEVEL, canCross, formatGeneration, getAromaForecast, getAutoForecast, getDescent, getForecast, getStability, MAX_SEEDS, MIN_SEEDS } from '../../config/seeds/breeding';
import { isHerb } from '../../config/seeds/waves';
import { findStrain } from '../../config/seeds/registry';
import { isUnnamed } from '../../config/seeds/unnamed';
import { SCENTS } from '../../config/seeds/scents';
import type { SeedStrain } from '../../config/seeds/types';
import { TRAITS } from '../../data/traits';
import { useNotification } from '../../hooks/useNotification';
import { MAX_NAME, MAX_OWN_STRAINS, MAX_POLLEN } from '../../store/breeding';
import { useGameStore } from '../../store/gameStore';
import { POLLINATED_CROP, usePlantStore } from '../../store/plantStore';
import { PlantVariety } from '../../types/plant';
import type { PlantState } from '../../types/plant';
import { formatNature, inheritNature, isBetterNature, isWorthCard } from '../../utils/nature';
import { Button } from '../UI';

const HINT = 'text-xs text-surface-500 dark:text-surface-400';

const AUTO_TEXT = {
  all: 'Все будут автоцветами.',
  some: 'Среди них могут встретиться автоцветы.',
  none: 'Автоцветов не будет: для цветения понадобится свет 12/12.',
};

/** Чего ждать от потомков */
const Forecast = ({ mother, father, selection }: { mother: SeedStrain; father: SeedStrain; selection: string }) => {
  const aroma = getAromaForecast(mother, father);
  const isUniform = getStability(mother) === 100 && getStability(father) === 100;
  return (
    <div className="rounded-lg bg-surface-50 dark:bg-surface-700 p-3 text-xs text-surface-700 dark:text-surface-200">
      <p>Поколение <b>{formatGeneration(getDescent(mother, father).generation)}</b>. {isUniform ? 'Все семена будут одинаковыми.' : 'Семена будут разными, выберите из них лучшие.'}</p>
      {mother.category === PlantVariety.WEED && <p className="mt-1">{AUTO_TEXT[getAutoForecast(mother, father)]}</p>}
      <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1">
        {getForecast(mother, father).map(({ key, min, max }) => {
          const [from, to] = [Math.round(min), Math.round(max)];
          return (
            <div key={key} className="flex justify-between gap-2">
              <dt>{key === 'resin' ? 'Смолистость' : TRAITS.find((t) => t.key === key)?.label}</dt>
              <dd className="font-bold whitespace-nowrap">{from === to ? from : `${from}–${to}`}</dd>
            </div>
          );
        })}
      </dl>
      {aroma && <p className="mt-2"><b>Запах.</b> {aroma.main.map((s) => SCENTS[s].name).join(' или ')} с ноткой {aroma.note.map((s) => SCENTS[s].of).join(' или ')}.</p>}
      <p className="mt-2 border-t border-surface-200 pt-2 dark:border-surface-600"><b>Отбор.</b> {selection}</p>
    </div>
  );
};

const PollinateForm = ({ plant, mother, onClose }: { plant: PlantState; mother: SeedStrain; onClose: () => void }) => {
  const { pollen, pollenNature } = useGameStore();
  const pollinatePlant = usePlantStore((s) => s.pollinatePlant);
  const { success, error } = useNotification();
  const donors = [mother, ...Object.keys(pollen).flatMap((id) => {
    const strain = findStrain(id);
    return strain && strain.id !== mother.id && canCross(mother, strain) ? [strain] : [];
  })];
  const [fatherId, setFatherId] = useState(donors[1]?.id ?? mother.id);
  const [name, setName] = useState('');
  const father = donors.find((s) => s.id === fatherId) ?? mother;
  const isSelf = father.id === mother.id;
  // Чистый сорт повторит сам себя, называть там нечего
  const isPure = isSelf && getStability(mother) === 100;
  const bred = inheritNature(plant.nature, isSelf ? plant.nature : pollenNature[father.id]?.[0]);
  /** Чистый сорт стал лучше: у семян из магазина появится своя карточка, а своя обновится */
  const isImproved = isPure && !!bred && (mother.own ? isBetterNature(bred, mother.own.bred) : isWorthCard(bred));
  const isCopy = isPure && (!!mother.own || !isImproved);
  const selection = isPure && !isImproved
    ? mother.own?.bred ? `У сорта он уже не хуже: ${formatNature(mother.own.bred)}. Для следующего шага нужен куст ещё лучше.` : 'Куст почти не отличается от обычного, семена получатся обычными.'
    : bred ? `Каждое семя получит в среднем: ${formatNature(bred)}. Это половина того, чем родители отличаются от обычных растений.`
    : 'Родители не лучше обычных растений, прибавки не будет.';

  const handleSubmit = () => {
    // Потомки от самоопыления остаются той же линией
    const title = name.trim() || (isImproved ? '' : isSelf ? mother.name.replace(/( S\d+)?( №\d+)?$/, '').slice(0, MAX_NAME - 4) + ` ${formatGeneration(getDescent(mother, father).generation)}` : '');
    if (pollinatePlant(plant.plantId, father.id, title)) {
      success('Опылено. Семена будут вместе с урожаем');
      onClose();
    } else error('Опылить не получилось');
  };

  return (
    <div className="mt-3 space-y-3">
      <fieldset>
        <legend className="text-sm text-surface-700 dark:text-surface-200">Чья пыльца?</legend>
        <div className="mt-1 space-y-1">
          {donors.map((s) => (
            <label key={s.id} className="flex items-center gap-2 py-1 text-sm text-surface-800 dark:text-surface-100">
              <input type="radio" name="father" className="h-4 w-4 accent-green-600" checked={s.id === father.id} onChange={() => setFatherId(s.id)} />
              <span>{s.id === mother.id ? 'Своя (самоопыление)' : `${s.name} × ${pollen[s.id]}`}</span>
            </label>
          ))}
        </div>
        {donors.length === 1 && <p className={HINT}>Чтобы скрестить два сорта, соберите пыльцу с другого цветущего растения того же вида.</p>}
      </fieldset>
      <Forecast mother={mother} father={father} selection={selection} />
      {isCopy ? <p className={HINT}>{isImproved ? 'Это чистый сорт: семена останутся в той же карточке, но станут лучше.' : 'Это чистый сорт: получатся такие же семена.'}</p> : (
        <label className="block text-sm text-surface-700 dark:text-surface-200">
          Название нового сорта
          <input
            type="text" value={name} maxLength={MAX_NAME} onChange={(e) => setName(e.target.value)} placeholder={isSelf ? 'Можно оставить пустым' : 'Например, Северный ветер'}
            className="mt-1 w-full px-3 py-2 rounded-lg border border-surface-200 dark:border-surface-600 bg-white dark:bg-surface-900 text-surface-800 dark:text-surface-100 placeholder-surface-400"
          />
        </label>
      )}
      <p className={HINT}>Растение отдаст силы семенам: урожая будет {POLLINATED_CROP * 100}% от обычного. Семян получится от {MIN_SEEDS} до {MAX_SEEDS}, чем лучше качество урожая, тем больше.</p>
      <div className="flex gap-2">
        <Button size="sm" variant="success" className="flex-1" onClick={handleSubmit}>Опылить</Button>
        <Button size="sm" variant="outline" className="flex-1" onClick={onClose}>Отмена</Button>
      </div>
    </div>
  );
};

/** Сбор пыльцы и опыление в окне растения */
export const BreedingBlock = ({ plant }: { plant: PlantState }) => {
  const [isOpen, setIsOpen] = useState(false);
  const { profile, pollen, ownStrains } = useGameStore();
  const collectPollen = usePlantStore((s) => s.collectPollen);
  const { success } = useNotification();
  const strain = findStrain(plant.strainId);
  const isFlowering = plant.stage === 'flowering' && plant.health > 0;
  if (!strain || isUnnamed(strain.id) || isHerb(plant.variety) || profile.level < BREEDING_LEVEL || (plant.stage === 'fruiting' && !plant.pollinated)) return null;

  const isPollenFull = (pollen[plant.strainId] ?? 0) >= MAX_POLLEN;
  const isBankFull = ownStrains.length >= MAX_OWN_STRAINS;
  const handleCollect = () => {
    if (collectPollen(plant.plantId)) success(`Пыльца собрана: ${strain.name}`);
  };

  return (
    <section className="border-t border-gray-200 dark:border-surface-700 pt-3">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300">Скрещивание</h3>
        <Link to="/seeds" className="text-xs underline text-surface-600 dark:text-surface-300">Банк семян</Link>
      </div>
      {plant.pollinated && <p className="mt-2 text-sm text-surface-700 dark:text-surface-200">Опылено: {plant.pollinated.fatherId === plant.strainId ? 'своей пыльцой' : findStrain(plant.pollinated.fatherId)?.name}. Семена будут вместе с урожаем.</p>}
      {!isFlowering && !plant.pollinated && <p className={`mt-1 ${HINT}`}>Когда растение зацветёт, с него можно будет собрать пыльцу или опылить его.</p>}
      {isFlowering && !isOpen && (
        <>
          <div className="mt-2 flex gap-2">
            <Button size="sm" variant="outline" className="flex-1" disabled={plant.pollenTaken || isPollenFull} onClick={handleCollect}>{plant.pollenTaken ? 'Пыльца собрана' : 'Собрать пыльцу'}</Button>
            {!plant.pollinated && <Button size="sm" variant="success" className="flex-1" disabled={isBankFull} onClick={() => setIsOpen(true)}>Опылить</Button>}
          </div>
          {isPollenFull && !plant.pollenTaken && <p className={`mt-1 ${HINT}`}>Пыльцы этого сорта уже {MAX_POLLEN} порций, больше не поместится.</p>}
          {isBankFull && !plant.pollinated && <p className={`mt-1 ${HINT}`}>Банк семян полон. Удалите ненужные карточки.</p>}
        </>
      )}
      {isFlowering && isOpen && !plant.pollinated && <PollinateForm plant={plant} mother={strain} onClose={() => setIsOpen(false)} />}
    </section>
  );
};
