export interface GearSpot {
  x: number;
  y: number;
  scale: number;
}

export interface GearArea {
  left: number;
  right: number;
  /** Перекладина или потолок, под которым висят приборы */
  beam: number;
  /** В теплице лампа поднята под конёк, и приборам хватает одного ряда */
  isGable: boolean;
}

export type HangingGear = 'sensors' | 'co2Sensor' | 'timer' | 'exhaust' | 'filter' | 'fan' | 'gasBag';

/** Середины приборов на большой картинке. Лампа всегда в центре, датчики слева, вытяжка справа */
export const getHangingGear = ({ left, right, beam, isGable }: GearArea): Record<HangingGear, GearSpot> => {
  const first = beam + 32;
  return {
    sensors: { x: left + 29, y: first, scale: 1.08 },
    co2Sensor: { x: isGable ? left + 114 : left + 29, y: isGable ? first : beam + 70, scale: 1.08 },
    // Газ тяжелее воздуха, поэтому пакет висит над листьями. 0,0 – петля пакета
    gasBag: { x: left + 74, y: beam + 56, scale: 0.95 },
    timer: { x: left + 70, y: first, scale: 0.86 },
    exhaust: { x: right - 25, y: first, scale: 1.08 },
    filter: { x: right - 43, y: first, scale: 1 },
    fan: { x: isGable ? right - 112 : right - 28, y: isGable ? first : beam + 78, scale: 1.12 },
  };
};

export type BenchItem = 'tank' | 'humidifier' | 'heater' | 'cooler' | 'co2';

export interface BenchCell {
  item: BenchItem;
  x: number;
  width: number;
}

export const BENCH_HEIGHT = 60;

/** Места в тумбе постоянные: купленный прибор не сдвигает остальные. Баку с автоматикой нужно больше места */
export const getBenchCells = (left: number, right: number): BenchCell[] => {
  const inner = right - left - 12;
  const wide = inner * 0.29;
  const narrow = (inner - wide) / 4;
  return (['tank', 'humidifier', 'heater', 'cooler', 'co2'] as const).map((item, i) => ({
    item, x: left + 6 + (i === 0 ? 0 : wide + narrow * (i - 1)), width: i === 0 ? wide : narrow,
  }));
};
