// src/components/Plant/PlantDisplay.tsx

import { getFloodState } from '../../utils/flooding';
import { Icon } from '../UI/Icon';
import { motion, AnimatePresence } from 'framer-motion';
import { useState } from 'react';
import type { PlantStage } from '../../types/plant';
import { PlantArt } from '../Art/PlantArt';
import { useGameStore } from '../../store/gameStore';
import { getStageLabel } from '../../data/stageLabels';

interface PlantDisplayProps {
  stage: PlantStage;
  progress: number;
  variety?: string;
  strainId?: string;
  diseases?: string[];
  health?: number;
  waterLevel?: number;
  flood?: number;
  tops?: number;
  tied?: boolean;
  shoots?: number;
  potId?: string;
  substrateId?: string;
  className?: string;
  interactive?: boolean;
  showLabels?: boolean;
}

// Компонент подсказки
const SymptomTooltip = ({ 
  visible, 
  title, 
  description, 
  recommendation,
  level = 1,
}: { 
  visible: boolean; 
  title: string; 
  description: string; 
  recommendation: string;
  level?: number;
}) => {
  if (!visible) return null;

  const detailLevel = level >= 8 ? 'detail' : level >= 5 ? 'medium' : 'basic';
  
  let recommendationText = recommendation;
  if (detailLevel === 'basic') {
    recommendationText = recommendation.split('.')[0] + '.';
  } else if (detailLevel === 'medium') {
    recommendationText = recommendation.split('.')[0] + '. ' + (recommendation.split('.')[1] || '');
  }

  return (
    <div className="absolute z-20 bg-black/80 text-white text-xs rounded-lg p-2 w-48 pointer-events-none shadow-lg" style={{ bottom: 'calc(100% + 8px)', left: '50%', transform: 'translateX(-50%)' }}>
      <p className="font-bold">{title}</p>
      <p className="text-gray-300 mt-1">{description}</p>
      <p className="text-yellow-300 mt-1">{recommendationText}</p>
    </div>
  );
};

// Словарь подсказок
const symptomDescriptions: Record<string, { title: string; description: string; recommendation: string }> = {
  yellowing: {
    title: 'Жёлтые листья',
    description: 'Листья теряют зелёный цвет из-за недостатка питательных веществ или стресса.',
    recommendation: 'Проверьте уровень NPK. Возможно, не хватает азота. Внесите комплексное удобрение.',
  },
  wilting: {
    title: 'Увядание',
    description: 'Растение теряет тургор, листья поникают из-за недостатка влаги или болезней корней.',
    recommendation: 'Немедленно полейте растение и проверьте влажность почвы. Убедитесь, что дренаж работает.',
  },
  flooded: {
    title: 'Перелив',
    description: 'Земля залита, корням нечем дышать. Листья желтеют и повисают, рост замедляется, а потом корни гниют.',
    recommendation: 'Не поливайте, пока земля не просохнет. Поливать пора, когда над растением появится капля.',
  },
  dead: {
    title: 'Растение погибло',
    description: 'Корни сгнили от перелива.',
    recommendation: 'Уберите его и посадите новое. Поливайте, когда земля подсохнет.',
  },
  phytophthora: {
    title: 'Фитофтора (грибковое заболевание)',
    description: 'Тёмные пятна на листьях, гниль плодов. Распространяется при высокой влажности.',
    recommendation: 'Обработайте фунгицидом. Снизьте влажность, улучшите вентиляцию. Удалите поражённые части.',
  },
  aphids: {
    title: 'Тля (вредители)',
    description: 'Мелкие насекомые, выделяют липкую росу, вызывают деформацию листьев и замедление роста.',
    recommendation: 'Обработайте инсектицидом или мыльным раствором. Привлеките естественных врагов (божьих коровок).',
  },
};

/** Самая важная проблема растения – о ней рассказывает подсказка */
const getMainSymptom = (diseases: string[], health: number, waterLevel: number, flood: number): string | null => {
  if (health <= 0) return 'dead';
  if (getFloodState({ flood }) !== 'none') return 'flooded';
  if (diseases.includes('phytophthora')) return 'phytophthora';
  if (diseases.includes('aphids')) return 'aphids';
  if (waterLevel < 20 || health < 30) return 'wilting';
  if (health < 50) return 'yellowing';
  return null;
};

export const PlantDisplay = ({
  stage,
  progress,
  variety,
  diseases = [],
  health = 100,
  waterLevel = 100,
  flood = 0,
  potId,
  substrateId,
  strainId,
  tops,
  tied,
  shoots,
  className = '',
  interactive = false,
  showLabels = true,
}: PlantDisplayProps) => {
  const [showHint, setShowHint] = useState(false);
  const level = useGameStore((state) => state.profile.level);

  const label = getStageLabel(stage, variety);
  const symptomKey = interactive ? getMainSymptom(diseases, health, waterLevel, flood) : null;
  const symptom = symptomKey ? symptomDescriptions[symptomKey] : null;

  return (
    <div className={`flex flex-col items-center ${className}`}>
      <AnimatePresence mode="wait">
        <motion.div
          key={stage}
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 1.05, opacity: 0 }}
          transition={{ duration: 0.4 }}
          className={`relative h-52 flex items-center justify-center ${symptom ? 'cursor-help' : ''}`}
          onMouseEnter={() => setShowHint(true)}
          onMouseLeave={() => setShowHint(false)}
          onClick={() => setShowHint(true)}
        >
          <PlantArt
            variety={variety}
            strainId={strainId}
            stage={stage}
            progress={Math.round(progress)}
            health={Math.round(health)}
            water={Math.round(waterLevel)}
            flood={Math.round(flood)}
            diseases={diseases}
            tops={tops}
            tied={tied}
            shoots={shoots}
            potId={potId}
            substrateId={substrateId}
            animated
            label={label}
            className="h-full w-auto"
          />
          {symptom && (
            <SymptomTooltip
              visible={showHint}
              title={symptom.title}
              description={symptom.description}
              recommendation={symptom.recommendation}
              level={level}
            />
          )}
        </motion.div>
      </AnimatePresence>

      {showLabels && (
        <>
          <h2 className="text-xl font-semibold text-green-700 mt-2">{label}</h2>
          <p className="text-sm text-gray-600"><Icon name="status.health" size="sm" /> {Math.round(health)}%</p>
          {diseases.length > 0 && (
            <p className="text-xs text-red-500 mt-1">
              {diseases.map((d) => symptomDescriptions[d]?.title ?? d).join(', ')}
            </p>
          )}
        </>
      )}
    </div>
  );
};

export default PlantDisplay;
