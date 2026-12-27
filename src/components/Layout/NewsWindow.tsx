import { useCallback, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { openFeedbackGroup } from '../../api/feedback';
import { NEWS } from '../../data/news';
import { useTutorialStep } from '../../hooks/useTutorial';
import { useGameStore } from '../../store/gameStore';
import { isWindowOpen } from '../../utils/windows';
import { Button } from '../UI/Button';
import { NewsList } from '../UI/NewsList';

const CHECK_EVERY_MS = 1000;

/** «Что нового» после обновления. Каждый игрок видит окно один раз, новичок – только со следующего обновления */
export const NewsWindow = () => {
  const [isOpen, setIsOpen] = useState(false);
  const seen = useGameStore((s) => s.newsSeen);
  const markNewsSeen = useGameStore((s) => s.markNewsSeen);
  const isLearning = useTutorialStep() !== null;
  const isGarden = useLocation().pathname === '/';
  const isNew = seen < NEWS.id;

  // Для новичка новое всё, поэтому сразу считаем прочитанным
  useEffect(() => {
    if (isNew && isLearning) markNewsSeen(NEWS.id);
  }, [isNew, isLearning, markNewsSeen]);

  useEffect(() => {
    if (!isNew || isLearning || !isGarden || isOpen) return;
    const timer = setInterval(() => {
      if (!document.hidden && !isWindowOpen()) setIsOpen(true);
    }, CHECK_EVERY_MS);
    return () => clearInterval(timer);
  }, [isNew, isLearning, isGarden, isOpen]);

  const handleClose = useCallback(() => {
    markNewsSeen(NEWS.id);
    setIsOpen(false);
  }, [markNewsSeen]);

  useEffect(() => {
    if (!isOpen) return;
    const close = (e: KeyboardEvent) => { if (e.key === 'Escape') handleClose(); };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [isOpen, handleClose]);

  if (!isOpen) return null;

  const handleFeedback = () => {
    handleClose();
    openFeedbackGroup();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" role="dialog" aria-modal="true" aria-label="Что нового" onClick={handleClose}>
      <div className="max-h-full w-full max-w-sm overflow-y-auto rounded-2xl bg-white p-5 text-surface-800 shadow-2xl dark:bg-surface-800 dark:text-surface-100" onClick={(e) => e.stopPropagation()}>
        <h2 className="text-xl font-bold">Что нового</h2>
        <NewsList />
        <Button className="mt-5 w-full" onClick={handleClose}>Понятно</Button>
        <Button variant="secondary" className="mt-2 w-full" onClick={handleFeedback}>Предложить идею</Button>
      </div>
    </div>
  );
};
