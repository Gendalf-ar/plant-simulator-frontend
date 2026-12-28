import type { IconName } from '../config/icons';
import type { Season } from '../types/game';
import type { HelperKind, Treatment } from '../types/equipment';
import { PlantStage } from '../types/plant';
import type { PlantState } from '../types/plant';
import { getMoldHumidity, getPestHumidity } from '../utils/conditions';
import { SIMULATION } from '../config/simulation';

const rules = SIMULATION.diseases;

export type AilmentId = 'phytophthora' | 'mildew' | 'aphids' | 'mites' | 'whitefly';

/** Всё, от чего зависит, заведётся ли напасть */
export interface Surroundings {
  plant: PlantState;
  stage: PlantStage;
  ideal: { tempMax: number; humidityMin: number; humidityMax: number };
  temperature: number;
  humidity: number;
  season: Season;
  /** Работает вентилятор или вытяжка */
  hasAirflow: boolean;
  /** Растения стоят не в боксе */
  isOpen: boolean;
  isOverfed: boolean;
}

export interface Ailment {
  id: AilmentId;
  name: string;
  kind: 'mold' | 'pest';
  icon: IconName;
  /** С какого уровня встречается: новичку хватает забот с поливом */
  level: number;
  /** Какое средство лечит */
  cure: Exclude<Treatment['type'], 'helper'>;
  cureName: string;
  /** Кто справляется с ней без химии */
  helper?: HelperKind;
  /** Не любит запах базилика */
  hatesBasil?: boolean;
  /** За сколько игровых дней плохих условий появляется */
  startDays: number;
  /** Насколько мешает растению, в долях здоровья */
  drain: number;
  looks: string;
  /** Предупреждение, пока растение ещё не заболело */
  warning: string;
  prevention: string;
  cured: string;
  isLikely: (s: Surroundings) => boolean;
}

const isYoung = (stage: PlantStage) => stage === PlantStage.SEED || stage === PlantStage.SPROUT;
const isCactus = (plant: PlantState) => plant.variety === 'cactus';

export const AILMENTS: Ailment[] = [
  {
    id: 'phytophthora', name: 'Фитофтора', kind: 'mold', icon: 'status.disease', level: 1,
    cure: 'fungicide', cureName: 'фунгицид', helper: 'bacillus', startDays: 0.4, drain: rules.drainPhytophthora,
    looks: 'Бурые пятна на листьях. Любит сырой и нежаркий воздух.',
    warning: 'Слишком сыро: скоро появится фитофтора',
    prevention: 'Проветрите: влажность должна опуститься ниже 80%',
    cured: 'Фитофтора вылечена',
    isLikely: ({ stage, ideal, temperature, humidity }) =>
      (stage === PlantStage.FLOWERING || stage === PlantStage.FRUITING) && humidity > getMoldHumidity(ideal) && temperature < rules.triggerTempMax,
  },
  {
    id: 'mildew', name: 'Мучнистая роса', kind: 'mold', icon: 'status.disease', level: 3,
    cure: 'fungicide', cureName: 'фунгицид', helper: 'bacillus', startDays: 1, drain: rules.drainMildew,
    looks: 'Белый налёт, будто листья посыпали мукой. Заводится там, где влажный воздух стоит на месте.',
    warning: 'Воздух застоялся: может появиться мучнистая роса',
    prevention: 'Поставьте вентилятор или включите вытяжку',
    cured: 'Мучнистая роса вылечена',
    isLikely: ({ plant, stage, temperature, humidity, hasAirflow }) =>
      !hasAirflow && !isYoung(stage) && !isCactus(plant) && humidity > rules.mildewHumidity && temperature >= rules.mildewTempMin && temperature <= rules.mildewTempMax,
  },
  {
    id: 'aphids', name: 'Тля', kind: 'pest', icon: 'status.pest', level: 1,
    cure: 'insecticide', cureName: 'инсектицид', helper: 'ladybugs', hatesBasil: true, startDays: 0.4, drain: rules.drainAphids,
    looks: 'Мелкие зелёные насекомые пьют сок. Нападают на слабые растения в сухом воздухе и на перекормленные.',
    warning: 'На растение поглядывает тля',
    prevention: 'Поднимите влажность, верните растению силы и не перекармливайте его',
    cured: 'Тли больше нет',
    isLikely: ({ plant, stage, ideal, humidity, isOverfed }) =>
      stage !== PlantStage.SEED && ((plant.health < rules.triggerHealth && humidity < getPestHumidity(ideal)) || (isOverfed && !isYoung(stage))),
  },
  {
    id: 'mites', name: 'Паутинный клещ', kind: 'pest', icon: 'status.pest', level: 4,
    cure: 'acaricide', cureName: 'акарицид', helper: 'phytoseiulus', startDays: 1, drain: rules.drainMites,
    looks: 'Светлые точки на листьях и тонкая паутинка. Размножается в сухую жару. Клещ не насекомое, поэтому инсектицид его не берёт.',
    warning: 'Жарко и сухо: может появиться паутинный клещ',
    prevention: 'Включите увлажнитель и остудите воздух',
    cured: 'Клеща больше нет',
    isLikely: ({ plant, stage, ideal, temperature, humidity }) =>
      !isYoung(stage) && !isCactus(plant) && temperature > Math.max(rules.mitesTemp, ideal.tempMax) && humidity < Math.min(rules.mitesHumidity, ideal.humidityMin),
  },
  {
    id: 'whitefly', name: 'Белокрылка', kind: 'pest', icon: 'status.pest', level: 6,
    cure: 'insecticide', cureName: 'инсектицид', helper: 'encarsia', hatesBasil: true, startDays: 1.5, drain: rules.drainWhitefly,
    looks: 'Крошечные белые мушки под листьями. Прилетает с улицы весной и летом.',
    warning: 'Рядом летает белокрылка',
    prevention: 'Держите растения в закрытом боксе или теплице, а рядом посадите базилик',
    cured: 'Белокрылки больше нет',
    isLikely: ({ plant, stage, temperature, season, isOpen }) =>
      isOpen && (season === 'spring' || season === 'summer') && !isYoung(stage) && !isCactus(plant) && temperature >= rules.whiteflyTemp,
  },
];

export const findAilment = (id: string): Ailment | undefined => AILMENTS.find((a) => a.id === id);

export interface Helper {
  kind: HelperKind;
  itemId: string;
  name: string;
  /** Короткое описание работы: «едят тлю» */
  work: string;
  /** В таком воздухе работают вдвое медленнее */
  isUneasy: (temperature: number, humidity: number) => boolean;
  uneasyHint?: string;
}

export const HELPERS: Helper[] = [
  { kind: 'ladybugs', itemId: 'treatment-ladybugs', name: 'Божьи коровки', work: 'едят тлю', isUneasy: (t) => t < 15 || t > 35, uneasyHint: 'Им удобнее при 15–35°' },
  { kind: 'phytoseiulus', itemId: 'treatment-phytoseiulus', name: 'Хищные клещи', work: 'охотятся на паутинного клеща', isUneasy: (t, h) => h < 60 || t > 30, uneasyHint: 'Работают быстрее, когда влажность от 60% и не жарче 30°' },
  { kind: 'encarsia', itemId: 'treatment-encarsia', name: 'Энкарзия', work: 'ищет личинок белокрылки', isUneasy: (t) => t < 18 || t > 32, uneasyHint: 'Ей удобнее при 18–32°' },
  { kind: 'bacillus', itemId: 'treatment-bacillus', name: 'Сенная палочка', work: 'защищает листья от грибка', isUneasy: () => false },
];

export const findHelper = (kind: HelperKind | undefined): Helper | undefined => HELPERS.find((h) => h.kind === kind);
