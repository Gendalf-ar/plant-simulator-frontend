import type { FruitColor, TraitKey } from '../../config/seeds/genetics';
import { expressColor, expressTrait } from '../../config/seeds/genetics';
import { HABIT_NAMES } from '../../config/seeds/look';
import type { SeedStrain } from '../../config/seeds/types';

const TRAITS: { key: TraitKey; label: string; strong: string; weak: string }[] = [
  { key: 'speed', label: 'Скорость роста', strong: 'Быстрый', weak: 'Медленный' },
  { key: 'yield', label: 'Урожайность', strong: 'Урожайный', weak: 'Мало плодов' },
  { key: 'price', label: 'Ценность плодов', strong: 'Дорогие плоды', weak: 'Дешёвые плоды' },
  { key: 'hardiness', label: 'Выносливость', strong: 'Выносливый', weak: 'Капризный' },
  { key: 'thrift', label: 'Экономность', strong: 'Экономный', weak: 'Прожорливый' },
];

const COLORS: Record<FruitColor, string> = {
  red: 'красная', purple: 'фиолетовая', green: 'зелёная', orange: 'оранжевая', yellow: 'жёлтая', pink: 'розовая', white: 'белая',
};

/** Коротко: чем сорт выделяется среди других */
export const StrainBadges = ({ strain }: { strain: SeedStrain }) => {
  const badges = TRAITS.flatMap(({ key, strong, weak }) => {
    const value = expressTrait(strain.genes[key]);
    if (value >= 4) return [{ text: strong, className: 'bg-green-100 text-green-900' }];
    return value <= 2 ? [{ text: weak, className: 'bg-amber-100 text-amber-900' }] : [];
  });
  if ((strain.resin ?? 0) >= 4) badges.push({ text: strain.resin === 5 ? 'Очень смолистый' : 'Смолистый', className: 'bg-green-100 text-green-900' });
  return (
    <div className="mt-1.5 flex flex-wrap gap-1">
      {badges.map(({ text, className }) => (
        <span key={text} className={`rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap ${className}`}>{text}</span>
      ))}
    </div>
  );
};

/** Подробно: все признаки сорта по пятибалльной шкале */
export const StrainTraits = ({ strain }: { strain: SeedStrain }) => (
  <dl className="space-y-1">
    {[
      ...TRAITS.map(({ key, label }) => ({ label, value: Math.round(expressTrait(strain.genes[key])) })),
      ...(strain.resin ? [{ label: 'Смолистость', value: strain.resin }] : []),
    ].map(({ label, value }) => {
      return (
        <div key={label} className="flex items-center justify-between gap-3">
          <dt className="text-surface-600">{label}</dt>
          <dd className="flex gap-1" role="img" aria-label={`${value} из 5`}>
            {[1, 2, 3, 4, 5].map((i) => (
              <span key={i} className={`h-2.5 w-2.5 rounded-full ${i <= value ? 'bg-primary-500' : 'bg-surface-200 dark:bg-surface-600'}`} />
            ))}
          </dd>
        </div>
      );
    })}
    {strain.habit && (
      <div className="flex justify-between gap-3">
        <dt className="text-surface-600">Тип</dt>
        <dd className="font-bold text-surface-800">{HABIT_NAMES[strain.habit]}</dd>
      </div>
    )}
    <div className="flex justify-between gap-3">
      <dt className="text-surface-600">Окраска</dt>
      <dd className="font-bold text-surface-800">{COLORS[expressColor(strain.genes.color)]}</dd>
    </div>
  </dl>
);
