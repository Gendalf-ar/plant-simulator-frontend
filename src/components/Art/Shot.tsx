interface ShotProps {
  /** Имя снимка в папке scene */
  name: string;
  /** Половина стороны кадра и высота его середины в единицах модели */
  half: number;
  at?: number;
  /** Сколько единиц сцены в единице модели */
  k: number;
}

/** Снимок объёмной модели. 0,0 – начало координат модели */
export const Shot = ({ name, half, at = 0, k }: ShotProps) => (
  <image href={`/images/equipment/scene/${name}.webp`} x={-half * k} y={(-at - half) * k} width={2 * half * k} height={2 * half * k} />
);
