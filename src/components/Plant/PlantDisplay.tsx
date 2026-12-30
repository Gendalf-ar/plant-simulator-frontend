import { TROUBLES } from '../../data/knowledge';
import type { TroubleId } from '../../data/knowledge';
import { AILMENTS } from '../../data/ailments';
// src/components/Plant/PlantDisplay.tsx

import { getFloodState } from '../../utils/flooding';
import { Icon } from '../UI/Icon';
import { m as motion, AnimatePresence } from 'framer-motion';
import { useState } from 'react';
import type { PlantStage } from '../../types/plant';
import { PlantArt } from '../Art/PlantArt';
import type { LeafSign } from '../../utils/plantLook';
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
  cut?: boolean;
  sign?: LeafSign;
  signPower?: number;
  size?: number;
  /** Нажатие на горшок */
  onPot?: () => void;
  potId?: string;
  substrateId?: string;
  className?: string;
  interactive?: boolean;
  /** Беды, причину которых игрок пока не знает: вместо неё показываем признак */
  unknown?: TroubleId[];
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
    <div role="status" className="mt-2 max-w-xs rounded-xl bg-amber-50 p-3 text-center text-sm text-amber-900 dark:bg-amber-900/40 dark:text-amber-100">
      <p className="font-bold">{title}</p>
      <p className="mt-1">{description}</p>
      <p className="mt-1 font-medium">{recommendationText}</p>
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
  sign_n: {
    title: 'Не хватает азота',
    description: 'Желтеют нижние, старые листья: растение отдаёт их запас молодым.',
    recommendation: 'Подкормите удобрением для роста.',
  },
  sign_k: {
    title: 'Не хватает калия',
    description: 'Края листьев желтеют и буреют, будто подсохли.',
    recommendation: 'Подкормите удобрением для цветения, в нём много калия.',
  },
  sign_p: {
    title: 'Не хватает фосфора',
    description: 'Листья тускло-тёмные, снизу лиловые. Корни и цветы развиваются слабо.',
    recommendation: 'Подкормите удобрением для цветения, в нём есть фосфор.',
  },
  sign_b: {
    title: 'Ожог удобрением',
    description: 'Листья тёмные, кончики бурые: лишние соли жгут корни.',
    recommendation: 'Промойте землю чистой водой. Кнопка есть в разделе «Питание».',
  },
  dead: {
    title: 'Растение погибло',
    description: 'Корни сгнили от перелива.',
    recommendation: 'Уберите его и посадите новое. Поливайте, когда земля подсохнет.',
  },
  ...Object.fromEntries(AILMENTS.map((a) => [a.id, { title: a.name, description: a.looks, recommendation: `Нужен ${a.cureName}. ${a.prevention}.` }])),
};

/** Самая важная проблема растения – о ней рассказывает подсказка */
const getMainSymptom = (diseases: string[], health: number, waterLevel: number, flood: number, sign?: LeafSign): string | null => {
  if (health <= 0) return 'dead';
  if (getFloodState({ flood }) !== 'none') return 'flooded';
  if (diseases.length > 0) return diseases[0];
  if (waterLevel < 20 || health < 30) return 'wilting';
  if (sign) return `sign_${sign}`;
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
  cut,
  sign,
  signPower,
  size,
  onPot,
  className = '',
  interactive = false,
  unknown = [],
  showLabels = true,
}: PlantDisplayProps) => {
  const [showHint, setShowHint] = useState(false);
  const level = useGameStore((state) => state.profile.level);

  const label = getStageLabel(stage, variety);
  const symptomKey = interactive ? getMainSymptom(diseases, health, waterLevel, flood, sign) : null;
  const hidden = unknown.find((id) => symptomKey === (id === 'salty' ? 'sign_b' : id));
  const symptom = hidden ? { title: TROUBLES[hidden].sign, description: 'Что это значит?', recommendation: 'Ответ ищите ниже, в разделе «Что с растением?».' } : symptomKey ? symptomDescriptions[symptomKey] : null;

  return (
    <div className={`flex flex-col items-center ${className}`}>
      <AnimatePresence mode="wait">
        <motion.div
          key={stage}
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 1.05, opacity: 0 }}
          transition={{ duration: 0.4 }}
          className={`relative h-52 flex items-center justify-center ${symptom ? 'cursor-pointer' : ''}`}
          onClick={() => setShowHint(!showHint)}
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
            cut={cut}
            sign={sign}
            signPower={signPower}
            size={size}
            onPot={onPot}
            potId={potId}
            substrateId={substrateId}
            animated
            label={label}
            className="h-full w-auto"
          />
        </motion.div>
      </AnimatePresence>
      {symptom && (
        <SymptomTooltip
          visible={showHint}
          title={symptom.title}
          description={symptom.description}
          recommendation={symptom.recommendation}
          level={level}
        />
      )}

      {showLabels && (
        <>
          <h2 className="text-xl font-semibold text-green-700 mt-2">{label}</h2>
          <p className="text-sm text-gray-600"><Icon name="status.health" size="sm" /> {Math.round(health)}%</p>
          {diseases.length > 0 && (
            <p className="text-xs text-red-500 mt-1">
              {diseases.map((d) => (unknown.some((id) => id === d) ? TROUBLES[d as TroubleId].sign : symptomDescriptions[d]?.title ?? d)).join(', ')}
            </p>
          )}
        </>
      )}
    </div>
  );
};

export default PlantDisplay;
