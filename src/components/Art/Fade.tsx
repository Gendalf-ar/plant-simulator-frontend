import { useState } from 'react';
import type { ReactNode } from 'react';

/** Появляется и исчезает постепенно. То, что видно с самого начала, стоит сразу */
export const Fade = ({ show, children }: { show: boolean; children: ReactNode }) => {
  const [isFirst] = useState(show);
  const [wasShown, setWasShown] = useState(show);
  if (show && !wasShown) setWasShown(true);
  if (!show && !wasShown) return null;
  return <g className={isFirst ? 'art-tint' : 'art-tint art-appear'} style={{ opacity: show ? 1 : 0, visibility: show ? 'visible' : 'hidden' }}>{children}</g>;
};
