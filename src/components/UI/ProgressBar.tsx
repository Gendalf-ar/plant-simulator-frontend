// src/components/UI/ProgressBar.tsx

interface ProgressBarProps {
  value: number; // 0–100
  max?: number;
  label?: string;
  color?: string;
  className?: string;
}

export const ProgressBar = ({
  value,
  max = 100,
  label,
  color = 'bg-green-500',
  className = '',
}: ProgressBarProps) => {
  const percent = Math.min(100, Math.max(0, (value / max) * 100));
  return (
    <div className={`w-full ${className}`}>
      {label && <div className="flex justify-between text-sm text-gray-600 mb-1">{label}</div>}
      <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-500 ${color}`}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
};