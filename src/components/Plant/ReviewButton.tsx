import { useNavigate } from 'react-router-dom';
import type { PlantState } from '../../types/plant';
import { encodeReview, findMistakes } from '../../utils/careLog';
import { Button } from '../UI';

/** Открывает в лаборатории опыт с ошибками этого растения. Если ошибок не было, кнопки нет */
export const ReviewButton = ({ plant, className = '' }: { plant: PlantState; className?: string }) => {
  const navigate = useNavigate();
  const mistakes = findMistakes(plant);
  if (mistakes.length === 0) return null;
  return <Button variant="outline" size="sm" className={`w-full ${className}`} onClick={() => navigate(`/lab?review=${encodeURIComponent(encodeReview(plant.strainId, mistakes))}`)}>Проверить, что пошло не так</Button>;
};
