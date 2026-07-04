// src/components/UI/StatusBadge.tsx

import { Icon } from './Icon';
import { usePlantStore } from '../../store/plantStore';

interface StatusBadgeProps {
  diseases: string[];
  health: number;
}

const diseaseLabels: Record<string, { label: string; icon: string }> = {
  phytophthora: { label: 'Фитофтора', icon: 'status.disease' },
  aphids: { label: 'Тля', icon: 'status.pest' },
};

export const StatusBadge = ({ diseases, health }: StatusBadgeProps) => {
  const { plants } = usePlantStore();
  const plant = plants.length > 0 ? plants[0] : null;

  // Если переданных diseases нет, но есть растение – используем его болезни
  const activeDiseases = diseases && diseases.length > 0 ? diseases : (plant?.diseases || []);

  if (!activeDiseases || activeDiseases.length === 0) {
    return (
      <span className="text-sm text-green-600 font-medium flex items-center gap-1">
        <Icon name="status.healthy" size="sm" /> Здорово
      </span>
    );
  }

  const labels = activeDiseases.map(d => diseaseLabels[d]?.label || d).join(' • ');
  return (
    <span className="text-sm text-red-500 font-medium flex flex-wrap items-center gap-1">
      {activeDiseases.map(d => <Icon key={d} name={diseaseLabels[d]?.icon as any || 'status.disease'} size="sm" />)}
      {labels}
      {health < 30 && (
        <span className="text-xs text-red-700 flex items-center gap-1">
          <Icon name="status.critical" size="sm" /> Критично!
        </span>
      )}
    </span>
  );
};