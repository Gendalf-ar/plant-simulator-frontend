import type { Ad } from '../../api/adsApi';
import { Button } from '../UI/Button';

interface AdCardProps {
  ad: Pick<Ad, 'title' | 'text' | 'button' | 'legal'>;
  image: string | null;
  onOpen: () => void;
  onClose?: () => void;
}

/** Рекламный баннер. Такой же видит владелец, когда заполняет объявление */
export const AdCard = ({ ad, image, onOpen, onClose }: AdCardProps) => (
  <aside aria-label="Реклама" className="ad-card p-3">
    <div className="flex items-start gap-3">
      {image && <img src={image} alt="" className="w-16 h-16 shrink-0 rounded-xl object-cover" />}
      <div className="flex-1 min-w-0">
        <p className="text-[11px] leading-tight text-surface-500 dark:text-surface-300 break-words">Реклама{ad.legal && `. ${ad.legal}`}</p>
        <p className="font-bold leading-snug text-surface-800 dark:text-surface-100 break-words">{ad.title}</p>
        {ad.text && <p className="text-xs text-surface-600 dark:text-surface-300 break-words">{ad.text}</p>}
      </div>
      {onClose && (
        <button type="button" onClick={onClose} aria-label="Закрыть рекламу" className="shrink-0 w-10 h-10 -mt-1 -mr-1 rounded-full bg-surface-100 dark:bg-surface-700 text-surface-600 dark:text-surface-200 font-bold">
          ✕
        </button>
      )}
    </div>
    <Button size="sm" className="w-full mt-2" onClick={onOpen}>{ad.button}</Button>
  </aside>
);
