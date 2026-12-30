import { lazy, Suspense } from 'react';
import type { ComponentType } from 'react';

interface FigureProps {
  id: string;
  night: boolean;
}

// Фигурки стоят не у всех, поэтому рисунки загружаются отдельно. Не загрузились – сад обходится без них
const DecorFigure = lazy<ComponentType<FigureProps>>(() => import('./DecorFigure').then((m) => ({ default: m.DecorFigure }), () => ({ default: () => null })));

export const LazyFigure = (props: FigureProps) => <Suspense fallback={null}><DecorFigure {...props} /></Suspense>;
