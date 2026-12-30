import { useEffect, useState } from 'react';

const loads = new Map<string, Promise<void>>();

/** Загружает снимок заранее, чтобы растение не пропадало, пока картинка в пути */
export const loadShot = (name: string): Promise<void> => {
  const known = loads.get(name);
  if (known) return known;
  if (typeof Image === 'undefined') return Promise.resolve();
  const image = new Image();
  image.src = `/images/plants/real/${name}.webp`;
  // Без связи снимок не придёт. Забываем о нём, чтобы попробовать в следующий раз
  const load = image.decode().catch(() => { loads.delete(name); throw new Error(name); });
  loads.set(name, load);
  return load;
};

interface Morphing {
  /** Какой это снимок. Пока он тот же, растение просто меняет размер и оттенок */
  key: string;
  /** Всё, что на нём видно, одной строкой */
  look: string;
  layers: { name: string }[];
}

/** Переход от снимка к снимку: прежний остаётся на месте, пока новый не загрузится и не проявится */
export const useMorph = <T extends Morphing>(live: T, ms: number): { shown: T; next: T | null } => {
  const [shown, setShown] = useState(live);
  const [next, setNext] = useState<T | null>(null);
  if (!next && live.key === shown.key && live.look !== shown.look) setShown(live);

  useEffect(() => {
    if (next || live.key === shown.key) return;
    let isActual = true;
    Promise.all(live.layers.map(({ name }) => loadShot(name))).then(() => { if (isActual) setNext(live); }, () => {});
    return () => { isActual = false; };
  }, [live, shown.key, next]);

  useEffect(() => {
    if (!next) return;
    const timer = setTimeout(() => { setShown(next); setNext(null); }, ms);
    return () => clearTimeout(timer);
  }, [next, ms]);

  return { shown: live.key === shown.key ? live : shown, next: next && live.key === next.key ? live : next };
};
