import { NEWS } from '../../data/news';

/** Пункты последнего обновления */
export const NewsList = () => (
  <ul className="mt-3 space-y-3">
    {NEWS.items.map(({ image, title, text }) => (
      <li key={title} className="flex items-center gap-3">
        <span className="tile h-14 w-14 shrink-0"><img src={image} alt="" className="h-12 w-12 object-contain" /></span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-bold">{title}</span>
          <span className="block text-sm text-surface-600 dark:text-surface-300">{text}</span>
        </span>
      </li>
    ))}
  </ul>
);
