import { useCallback, useState } from 'react';

/** Отношение высоты элемента к ширине и его ширина в точках экрана. Меняются вместе с экраном */
export const useElementRatio = () => {
  const [size, setSize] = useState({ ratio: 1.9, width: 390 });
  const ref = useCallback((node: HTMLElement | null) => {
    if (!node) return;
    const measure = () => {
      const { clientWidth, clientHeight } = node;
      if (clientWidth > 0) setSize((old) => (old.width === clientWidth && old.ratio === clientHeight / clientWidth ? old : { ratio: clientHeight / clientWidth, width: clientWidth }));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return [ref, size.ratio, size.width] as const;
};
