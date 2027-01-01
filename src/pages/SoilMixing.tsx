import { useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { CompostCard } from '../components/Soil/CompostCard';
import { FeedMix } from '../components/Soil/FeedMix';
import { LifeMeter } from '../components/Soil/LifeMeter';
import { MixPicture, SoilPicture } from '../components/Soil/SoilPicture';
import { SoilVerdict } from '../components/Soil/SoilVerdict';
import { Button, Card, Icon, TabBar } from '../components/UI';
import { StepButton } from '../components/UI/StepButton';
import { getEquipmentImage } from '../data/imagePaths';
import { VARIETY_NAMES } from '../data/seasons';
import { SOIL_COMPONENTS, SOIL_LEVEL, SOIL_TASTES } from '../data/soil';
import { useNotification } from '../hooks/useNotification';
import { useGameStore } from '../store/gameStore';
import { usePlantStore } from '../store/plantStore';
import { getMixLife, MAX_MIX_NAME } from '../store/soil';
import type { SoilMix } from '../store/soil';
import { PlantVariety } from '../types/plant';
import { formatCoins } from '../utils/formatCoins';
import {
  blend, countParts, describeRecipe, formatFit, getAir, getComponentLock, getMixId, getMixPrice, getPotLiters, getSoilFit, parseMix, PARTS,
} from '../utils/soil';
import type { Recipe } from '../utils/soil';

const VARIETIES = Object.values(PlantVariety);
const POTS = [1, 5, 10];
const FIELD = 'mt-1 w-full rounded-lg border border-surface-200 bg-white px-3 py-2 text-sm text-surface-800 dark:border-surface-600 dark:bg-surface-900 dark:text-surface-100';

const Meter = ({ label, value }: { label: string; value: number }) => (
  <div className="text-xs text-surface-600 dark:text-surface-300">
    <div className="flex justify-between"><span>{label}</span><span className="tabular-nums">{Math.round(value * 100)}%</span></div>
    <div className="meter mt-0.5 h-2 w-full"><div className="bg-primary-500 transition-all" style={{ width: `${Math.min(100, value * 100)}%` }} /></div>
  </div>
);

/** Свойства смеси в долях от лучшего компонента */
const SoilMeters = ({ recipe }: { recipe: Recipe }) => {
  const { waterRetention, cec, nutritionBonus } = blend('', recipe);
  return (
    <div className="min-w-0 flex-1 space-y-1.5">
      <Meter label="Воздух" value={getAir(recipe) / PARTS} />
      <Meter label="Держит воду" value={waterRetention / 0.9} />
      <Meter label="Питание" value={nutritionBonus / 1.8} />
      <Meter label="Держит удобрения" value={cec / 45} />
    </div>
  );
};

interface MixCardProps {
  mix: SoilMix;
  onRepeat: () => void;
  onPlant: () => void;
}

const MixCard = ({ mix, onRepeat, onPlant }: MixCardProps) => {
  const deleteMix = useGameStore((s) => s.deleteMix);
  const recipe = parseMix(mix.id);
  if (!recipe) return null;
  const suits = VARIETIES.map((variety) => ({ variety, fit: getSoilFit(recipe, variety) })).filter(({ fit }) => fit.score > 0.5).sort((a, b) => b.fit.score - a.fit.score);
  const handleDelete = () => {
    if (window.confirm(mix.liters > 0 ? `Удалить «${mix.name}» и ${mix.liters} л смеси? Монеты не вернутся.` : `Удалить рецепт «${mix.name}»?`)) deleteMix(mix.id);
  };
  return (
    <li className="flex gap-3 rounded-xl bg-white p-3 shadow-card dark:bg-surface-800">
      <MixPicture id={mix.id} className="h-14 w-14 shrink-0" />
      <div className="min-w-0 flex-1">
        <p className="flex justify-between gap-2 font-bold leading-tight text-surface-800 dark:text-surface-100"><span className="min-w-0 break-words">{mix.name}</span><span className="shrink-0 tabular-nums">{mix.liters} л</span></p>
        <p className="text-xs text-surface-500 dark:text-surface-400">{describeRecipe(recipe)}</p>
        <p className="mt-1 text-xs text-surface-600 dark:text-surface-300">
          {suits.length ? `Лучше всего для ${SOIL_TASTES[suits[0].variety].forWhom}: ${formatFit(suits[0].fit)}` : 'Ни одной культуре не подходит'}
        </p>
        {mix.liters > 0 && <div className="mt-2"><LifeMeter life={getMixLife(mix)} /></div>}
        <FeedMix mix={mix} />
        <div className="mt-2 flex flex-wrap gap-2">
          {mix.liters > 0 && <Button size="sm" onClick={onPlant}>Посадить</Button>}
          <Button size="sm" variant="outline" onClick={onRepeat}>Замесить ещё</Button>
          <Button size="sm" variant="outline" ariaLabel={`Удалить ${mix.name}`} onClick={handleDelete}>Удалить</Button>
        </div>
      </div>
    </li>
  );
};

/** Замес земли: доли компонентов, что получится и кому подойдёт */
export const SoilMixing = () => {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { success, error } = useNotification();
  const { mixes, profile, inventory, selectedEquipment, mixSoil, getMixProblem } = useGameStore();
  const freePotId = usePlantStore((s) => s.getFreePotId());
  const [variety, setVariety] = useState<PlantVariety>(() => VARIETIES.find((v) => v === params.get('for')) ?? PlantVariety.TOMATO);
  const [recipe, setRecipe] = useState<Recipe>(() => parseMix(SOIL_TASTES[variety].recipe)!);
  const orderRef = useRef<HTMLDivElement>(null);
  const [pots, setPots] = useState(5);
  /** null – название подставляет игра */
  const [ownName, setOwnName] = useState<string | null>(null);

  const total = countParts(recipe);
  const left = PARTS - total;
  const same = mixes.find((m) => m.id === getMixId(recipe));
  const name = ownName ?? same?.name ?? `Смесь для ${SOIL_TASTES[variety].forWhom}`;
  const potLiters = getPotLiters(freePotId ?? selectedEquipment.potId);
  const liters = potLiters * pots;
  const isReady = left === 0 && !!parseMix(getMixId(recipe));
  const problem = isReady ? getMixProblem(recipe, liters) : null;

  const load = (next: Recipe, nextName: string | null = null) => {
    setRecipe(next);
    setOwnName(nextName);
  };
  const handleVariety = (next: PlantVariety) => {
    setVariety(next);
    // Готовый рецепт меняется вместе с культурой, а свой остаётся: видно, подойдёт ли он ей
    if (getMixId(recipe) === SOIL_TASTES[variety].recipe) load(parseMix(SOIL_TASTES[next].recipe)!);
  };
  const handleMix = () => {
    if (mixSoil(recipe, liters, name)) success(`«${name.trim() || 'Моя смесь'}»: готово ${liters} л`);
    else error(getMixProblem(recipe, liters) ?? 'Не получилось');
  };
  const handleRepeat = (mix: SoilMix) => {
    load(parseMix(mix.id)!, mix.name);
    orderRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-gradient-green pb-28">
      <div className="mx-auto max-w-md space-y-4 px-4 py-6">
        <div className="flex items-center gap-3">
          <button type="button" aria-label="Назад" className="tile h-10 w-10 shrink-0" onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/'))}><Icon name="common.back" size="sm" /></button>
          <h1 className="page-title min-w-0 flex-1">Замесы</h1>
          <span className="flex items-center gap-1 rounded-full bg-white py-1.5 pl-1.5 pr-3 text-sm font-bold tabular-nums text-surface-800 shadow-card dark:bg-surface-800 dark:text-surface-100">
            <Icon name="common.coins" size="md" className="-my-1" /> {formatCoins(profile.coins)}
          </span>
        </div>

        {profile.level < SOIL_LEVEL ? (
          <Card className="text-center text-sm text-surface-600 dark:text-surface-300">Замесы откроются на {SOIL_LEVEL} уровне. Пока хватит обычной земли: она не кончается.</Card>
        ) : (
          <>
            <div>
              <p className="mb-2 text-sm font-bold text-surface-700 dark:text-surface-200">Для кого смесь</p>
              <div className="flex flex-wrap gap-2">
                {VARIETIES.map((v) => (
                  <button key={v} type="button" aria-pressed={v === variety} className={`chip capitalize ${v === variety ? 'chip-active' : ''}`} onClick={() => handleVariety(v)}>{VARIETY_NAMES[v]}</button>
                ))}
              </div>
            </div>

            <Card>
              <div className="flex items-center gap-4">
                <SoilPicture recipe={recipe} className="h-24 w-24 shrink-0" />
                <SoilMeters recipe={recipe} />
              </div>
              <div className="mt-3" aria-live="polite">
                {isReady ? <SoilVerdict recipe={recipe} variety={variety} /> : (
                  <p className="rounded-lg bg-amber-50 p-3 text-sm font-bold text-amber-800 dark:bg-amber-900/30 dark:text-amber-200">{left > 0 ? `Добавьте ещё ${left * 10}% состава` : 'Нужно хотя бы два компонента'}</p>
                )}
              </div>
            </Card>

            <Card>
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-semibold text-surface-800 dark:text-surface-100">Состав</h2>
                <Button size="sm" variant="secondary" disabled={getMixId(recipe) === SOIL_TASTES[variety].recipe} onClick={() => load(parseMix(SOIL_TASTES[variety].recipe)!)}>Готовый рецепт</Button>
              </div>
              <ul className="mt-2 divide-y divide-surface-100 dark:divide-surface-700">
                {SOIL_COMPONENTS.map((component) => {
                  const parts = recipe[component.code] ?? 0;
                  const lock = getComponentLock(component, profile.level, inventory);
                  const change = (direction: 1 | -1) => setRecipe({ ...recipe, [component.code]: parts + direction });
                  return (
                    <li key={component.code} className="flex items-center gap-2 py-1.5">
                      <img src={getEquipmentImage(component.id)} alt="" className={`h-10 w-10 shrink-0 object-contain ${lock ? 'opacity-50' : ''}`} />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-bold leading-tight text-surface-800 dark:text-surface-100">{component.name}</p>
                        <p className="text-xs leading-tight text-surface-500 dark:text-surface-400">{lock ?? component.about}</p>
                      </div>
                      {(!lock || parts > 0) && (
                        <div className="flex shrink-0 items-center">
                          <StepButton direction={-1} label={component.name} disabled={parts === 0} onStep={change} />
                          <span className="w-11 text-center text-sm font-bold tabular-nums text-surface-800 dark:text-surface-100">{parts * 10}%</span>
                          <StepButton direction={1} label={component.name} disabled={left <= 0 || !!lock} onStep={change} />
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </Card>

            <div ref={orderRef}><Card>
              <label className="block text-sm font-medium text-surface-700 dark:text-surface-200">
                Название
                <input type="text" value={name} maxLength={MAX_MIX_NAME} onChange={(e) => setOwnName(e.target.value)} className={FIELD} />
              </label>
              <p className="mt-3 text-sm font-medium text-surface-700 dark:text-surface-200">На сколько посадок (в ваш горшок входит {potLiters} л)</p>
              <div className="mt-1 flex gap-2">
                {POTS.map((count) => (
                  <button key={count} type="button" aria-pressed={pots === count} className={`chip flex-1 justify-center text-center ${pots === count ? 'chip-active' : ''}`} onClick={() => setPots(count)}>{count}</button>
                ))}
              </div>
              <Button className="mt-3 w-full" disabled={!isReady || !!problem} onClick={handleMix}>
                {isReady ? <>Замесить {liters} л за <Icon name="common.coins" size="sm" /> {formatCoins(getMixPrice(recipe, liters))}</> : left > 0 ? `Не хватает ${left * 10}% состава` : 'Нужно хотя бы два компонента'}
              </Button>
              {problem && <p className="mt-2 text-center text-xs text-red-600 dark:text-red-300">{problem}</p>}
              {same && <p className="mt-2 text-center text-xs text-surface-500 dark:text-surface-400">Уже есть {same.liters} л такой смеси</p>}
            </Card></div>

            <CompostCard />

            {mixes.length > 0 && (
              <section>
                <h2 className="mb-2 font-semibold text-surface-800 dark:text-surface-100">Ваши смеси</h2>
                <p className="-mt-1 mb-2 text-xs text-surface-600 dark:text-surface-300">Нажмите «Посадить» или выберите смесь в саду, когда будете сажать семя. После урожая земля вернётся сюда. Долгий куст истощает её сильнее, компост восстанавливает.</p>
                <ul className="space-y-3">{mixes.map((mix) => <MixCard key={mix.id} mix={mix} onRepeat={() => handleRepeat(mix)} onPlant={() => navigate('/', { state: { mixId: mix.id } })} />)}</ul>
              </section>
            )}
          </>
        )}
      </div>
      <TabBar />
    </div>
  );
};
