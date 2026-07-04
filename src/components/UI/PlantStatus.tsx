// src/components/UI/PlantStatus.tsx

interface PlantStatusProps {
  diseases: string[];
  health: number;
}

const diseaseNames: Record<string, string> = {
  phytophthora: '⚠️ Фитофтора (грибок)',
  aphids: '🐛 Тля (вредитель)',
};

export const PlantStatus = ({ diseases, health }: PlantStatusProps) => {
  if (!diseases || diseases.length === 0) {
    return <div className="text-sm text-green-600 font-medium">🌿 Растение здорово</div>;
  }

  const messages = diseases.map(d => diseaseNames[d] || d);
  return (
    <div className="text-sm text-red-500 font-medium">
      {messages.join(' • ')}
      {health < 30 && <span className="block text-xs text-red-700">⚠️ Критическое состояние!</span>}
    </div>
  );
};