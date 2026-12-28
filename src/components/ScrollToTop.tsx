import { useEffect, useLayoutEffect } from 'react';
import { NavigationType, useLocation, useNavigationType } from 'react-router-dom';
import { noteSection } from '../services/bugReport';

/** Новая страница открывается с начала. Кнопка «Назад» место не сбрасывает */
export const ScrollToTop = () => {
  const { pathname } = useLocation();
  const type = useNavigationType();
  useLayoutEffect(() => {
    if (type !== NavigationType.Pop) window.scrollTo(0, 0);
  }, [pathname, type]);
  useEffect(() => noteSection(pathname), [pathname]);
  return null;
};
