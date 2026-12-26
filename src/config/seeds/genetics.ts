/** Проявление признака: 1 – слабо, 3 – обычно, 5 – сильно */
export type Allele = 1 | 2 | 3 | 4 | 5;
export type TraitKey = 'speed' | 'yield' | 'price' | 'hardiness' | 'thrift';
export type FruitColor = 'red' | 'purple' | 'green' | 'orange' | 'yellow' | 'pink' | 'white';

/** У каждого признака два гена: по одному от матери и отца. У чистых сортов они одинаковые */
export type Genes = Record<TraitKey, [Allele, Allele]> & { color: [FruitColor, FruitColor] };

type Gene<T> = T | [T, T];

const pair = <T extends string | number>(gene: Gene<T>): [T, T] => (Array.isArray(gene) ? gene : [gene, gene]);

export const genes = (
  speed: Gene<Allele>, crop: Gene<Allele>, price: Gene<Allele>, hardiness: Gene<Allele>, thrift: Gene<Allele>, color: Gene<FruitColor>,
): Genes => ({
  speed: pair(speed), yield: pair(crop), price: pair(price), hardiness: pair(hardiness), thrift: pair(thrift), color: pair(color),
});

/** Слабый ген доминирует: сильный признак полностью виден, только когда он достался от обоих родителей */
export const expressTrait = ([a, b]: [Allele, Allele]): number => Math.min(a, b) + Math.abs(a - b) * 0.25;

// Чем раньше цвет в списке, тем он сильнее
const COLOR_DOMINANCE: FruitColor[] = ['red', 'purple', 'green', 'orange', 'yellow', 'pink', 'white'];

export const expressColor = ([a, b]: [FruitColor, FruitColor]): FruitColor =>
  COLOR_DOMINANCE.indexOf(a) <= COLOR_DOMINANCE.indexOf(b) ? a : b;

/** Множители, которые даёт набор генов. При оценке 3 каждый равен 1 */
export const getTraitEffects = (g: Genes) => {
  const from3 = (key: TraitKey) => expressTrait(g[key]) - 3;
  return {
    growthTime: 1 - 0.075 * from3('speed'),
    crop: 1 + 0.1 * from3('yield'),
    price: 1 + 0.075 * from3('price'),
    /** Насколько сильно растение страдает от плохих условий */
    stress: 1 - 0.25 * from3('hardiness'),
    /** Расход воды и питания */
    appetite: 1 - 0.15 * from3('thrift'),
  };
};
