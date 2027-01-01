import { useState } from 'react';
import { Link } from 'react-router-dom';
import { SeedPacket } from '../components/Art/SeedPacket';
import { OwnStrainCard } from '../components/Breeding/OwnStrainCard';
import { SproutTray } from '../components/Breeding/SproutTray';
import { Nursery } from '../components/Breeding/Nursery';
import { Card, Icon, TabBar } from '../components/UI';
import { findStrain } from '../config/seeds/registry';
import { shopService } from '../services/shopService';
import { MAX_OWN_STRAINS } from '../store/breeding';
import { useGameStore } from '../store/gameStore';
import { BREEDING_LEVEL } from '../config/seeds/breeding';
import { NATURE_LEVEL } from '../utils/nature';

const STEPS = [
  'Когда растение зацветёт, откройте его карточку в саду и соберите пыльцу. Она хранится здесь сколько угодно.',
  'Опылите этой пыльцой другое цветущее растение того же вида и дайте новому сорту имя.',
  'Соберите урожай: вместе с ним придут семена. Гены они получат от обоих родителей.',
];
const TERMS = [
  ['F1', 'потомки двух разных сортов. Сильные признаки часто прячутся и проявляются в следующем поколении. Потомки двух растений из F1 будут F2.'],
  ['S1', 'потомки от самоопыления. Семена разные, среди них ищут лучшие. Следующие поколения будут S2, S3 и дальше.'],
  ['BX', 'сорт скрестили с одним из его предков, чтобы закрепить признаки этого предка.'],
  ['Отбор', 'потомки получают половину того, чем родители отличаются от обычных растений. Выбирайте лучший куст, опыляйте его своей пыльцой и повторяйте: с каждым удачным шагом семена будут лучше.'],
  ['Стабильность', 'чем она выше, тем больше потомки похожи на родителя. При 100% сорт чистый и повторяет сам себя.'],
];

/** Банк семян: пыльца и сорта, которые вывел игрок */
export const SeedBank = () => {
  const { ownStrains, pollen } = useGameStore();
  const level = useGameStore((s) => s.profile.level);
  const [variety, setVariety] = useState<string | null>(null);
  const donors = Object.entries(pollen);
  const varieties = shopService.getSeedVarieties().filter(({ key }) => ownStrains.some((s) => s.category === key));
  const shown = ownStrains.filter((s) => !variety || s.category === variety).reverse();

  return (
    <div className="min-h-screen bg-gradient-green pb-28">
      <div className="max-w-md mx-auto px-4 py-6 space-y-3">
        <div className="flex items-center gap-3">
          <Link to="/inventory" aria-label="Назад к инвентарю" className="tile w-10 h-10"><Icon name="common.back" size="sm" /></Link>
          <h1 className="page-title">Банк семян</h1>
        </div>
        {level < BREEDING_LEVEL && <Card className="text-sm text-surface-700 dark:text-surface-200">Скрещивание откроется на {BREEDING_LEVEL} уровне.</Card>}

        <SproutTray />

        {level >= NATURE_LEVEL && <Nursery />}

        <Card className="text-surface-800 dark:text-surface-100">
          <details open={ownStrains.length === 0}>
            <summary className="font-semibold cursor-pointer">Как вывести свой сорт</summary>
            <ol className="mt-2 list-decimal space-y-2 pl-5 text-sm">{STEPS.map((step) => <li key={step}>{step}</li>)}</ol>
            <dl className="mt-3 space-y-2 text-sm">
              {TERMS.map(([term, text]) => <div key={term}><dt className="inline font-bold">{term}</dt>: <dd className="inline">{text}</dd></div>)}
            </dl>
          </details>
        </Card>

        <Card className="text-surface-800 dark:text-surface-100">
          <h2 className="font-semibold">Пыльца</h2>
          {donors.length === 0 ? <p className="mt-1 text-sm text-surface-500 dark:text-surface-400">Пока пусто. Её собирают с цветущих растений.</p> : (
            <ul className="mt-2 space-y-2">
              {donors.map(([id, count]) => (
                <li key={id} className="flex items-center gap-3 text-sm">
                  <span className="tile w-9 h-9 shrink-0"><SeedPacket strainId={id} className="w-7 h-7" /></span>
                  <span className="flex-1 min-w-0">{findStrain(id)?.name}</span>
                  <span className="text-xs text-surface-500 dark:text-surface-400">порций: {count}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <h2 className="pt-2 font-semibold text-surface-800 dark:text-surface-100">Мои сорта: {ownStrains.length} из {MAX_OWN_STRAINS}</h2>
        {varieties.length > 1 && (
          <div className="flex flex-wrap gap-2">
            {[{ key: null, label: 'Все' }, ...varieties].map(({ key, label }) => (
              <button key={label} type="button" aria-pressed={variety === key} className={`chip ${variety === key ? 'chip-active' : ''}`} onClick={() => setVariety(key)}>{label}</button>
            ))}
          </div>
        )}
        {ownStrains.length === 0 && <p className="text-sm text-surface-600 dark:text-surface-300">Здесь появятся сорта, которые вы выведете.</p>}
        <ul className="space-y-3">{shown.map((own) => <OwnStrainCard key={own.id} own={own} />)}</ul>
      </div>
      <TabBar />
    </div>
  );
};
