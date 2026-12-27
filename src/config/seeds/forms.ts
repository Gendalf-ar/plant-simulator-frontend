/** Форма плодов, у кактусов – форма тела. У сортов канны её нет: там вид куста */
export type FruitForm =
  | 'cherry' | 'round' | 'plum' | 'beef' | 'striped'
  | 'chili' | 'habanero' | 'cone' | 'bell'
  | 'gherkin' | 'long' | 'lemon'
  | 'ball' | 'tufts' | 'cluster' | 'barrel' | 'column' | 'pads' | 'star' | 'leaf'
  | 'heart' | 'wild'
  | 'disc' | 'teddy';

export const FORM_NAMES: Record<FruitForm, string> = {
  cherry: 'черри', round: 'круглая', plum: 'сливка', beef: 'крупная', striped: 'полосатая',
  chili: 'стручок', habanero: 'фонарик', cone: 'конус', bell: 'кубик',
  gherkin: 'корнишон', long: 'длинная', lemon: 'лимон',
  ball: 'шар', tufts: 'пушистая', cluster: 'подушка', barrel: 'бочка', column: 'столбик', pads: 'лепёшки', star: 'звезда', leaf: 'листовая',
  heart: 'сердечко', wild: 'лесная',
  disc: 'корзинка', teddy: 'махровая',
};

/** Чем раньше форма в списке, тем она сильнее */
const FORM_DOMINANCE = Object.keys(FORM_NAMES) as FruitForm[];

/** Форма, если для сорта она не задана */
const DEFAULT_FORMS: Record<string, FruitForm> = { tomato: 'round', pepper: 'bell', cucumber: 'long', cactus: 'column', strawberry: 'heart', sunflower: 'disc' };

export const getDefaultForm = (variety: string): FruitForm | undefined => DEFAULT_FORMS[variety];

export const expressForm = ([a, b]: [FruitForm, FruitForm]): FruitForm =>
  FORM_DOMINANCE.indexOf(a) <= FORM_DOMINANCE.indexOf(b) ? a : b;
