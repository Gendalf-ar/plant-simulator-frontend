// src/components/UI/PlantRecommendations.tsx

import { Icon } from './Icon';
import { usePlantProblems } from '../../hooks/usePlantProblems';

export const PlantRecommendations = () => {
  const {
    hasProblems,
    visibleProblems,
    recommendations,
    totalProblems,
    visibleProblemsCount,
    hiddenProblemsCount,
    nextLevel,
    problemsAtNextLevel,
  } = usePlantProblems();

  if (!hasProblems && totalProblems === 0) {
    return (
      <div className="mt-4 p-4 bg-green-50 dark:bg-green-900/20 rounded-xl flex items-center gap-2 text-green-700 dark:text-green-300 border border-green-200 dark:border-green-800">
        <Icon name="status.healthy" size="md" />
        <span className="text-sm font-medium">Все растения здоровы! 🌿</span>
      </div>
    );
  }

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'disease': return 'status.disease';
      case 'pest': return 'status.pest';
      case 'deficiency': return 'status.nutrition';
      case 'health': return 'status.health';
      default: return 'common.info';
    }
  };

  return (
    <div className="mt-4 p-4 bg-white dark:bg-surface-800 rounded-xl shadow-card border border-red-200 dark:border-red-800">
      <div className="flex items-center gap-2 mb-3">
        <Icon name="common.info" size="md" className="text-red-500" />
        <h3 className="font-semibold text-surface-800 dark:text-surface-100">
          Рекомендации по уходу
        </h3>
        <span className="text-xs bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 px-2 py-0.5 rounded-full ml-auto">
          {visibleProblemsCount} проблем
        </span>
      </div>

      {visibleProblems.length > 0 && (
        <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
          {visibleProblems.map((problem, index) => (
            <div
              key={index}
              className={`flex items-start gap-2 p-2 bg-surface-50 dark:bg-surface-700 rounded-lg border-l-4 ${
                problem.severity === 'high' ? 'border-red-400' : problem.severity === 'medium' ? 'border-yellow-400' : 'border-blue-400'
              }`}
            >
              <Icon name={getTypeIcon(problem.type) as any} size="sm" className="mt-0.5" />
              <div className="flex-1 text-sm">
                <p className="text-surface-700 dark:text-surface-200 font-medium">
                  {problem.message}
                </p>
                <p className="text-xs text-surface-500 dark:text-surface-400">
                  {problem.recommendation}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      {hiddenProblemsCount > 0 && (
        <div className="mt-3 pt-2 border-t border-surface-200 dark:border-surface-700">
          <div className="flex items-center gap-2 text-xs text-surface-500 dark:text-surface-400">
            <Icon name="common.info" size="sm" />
            <span>
              {hiddenProblemsCount} скрытых проблем. Повысьте уровень до {nextLevel} ({problemsAtNextLevel} новых подсказок)
            </span>
          </div>
        </div>
      )}

      {recommendations.length > 0 && (
        <div className="mt-3 pt-2 border-t border-surface-200 dark:border-surface-700">
          <p className="text-xs font-medium text-surface-600 dark:text-surface-300">Краткие рекомендации:</p>
          <ul className="text-xs text-surface-500 dark:text-surface-400 list-disc list-inside">
            {recommendations.map((rec, idx) => (
              <li key={idx}>{rec}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};