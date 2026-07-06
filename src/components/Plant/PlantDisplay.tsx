// src/components/Plant/PlantDisplay.tsx

import { motion, AnimatePresence } from 'framer-motion';
import { useState } from 'react';
import type { PlantStage } from '../../types/plant';
import { plantStageImages, plantStageImagesByVariety } from '../../data/imagePaths';
import { ImageWithFallback } from '../UI/ImageWithFallback';
import { useGameStore } from '../../store/gameStore';

interface PlantDisplayProps {
  stage: PlantStage;
  progress: number;
  variety?: string;
  diseases?: string[];
  health?: number;
  className?: string;
  interactive?: boolean;
  showLabels?: boolean; // ✅ добавлен
}

const stageEmojis: Record<PlantStage, string> = {
  seed: '🌰',
  sprout: '🌱',
  young: '🌿',
  mature: '🌳',
  flowering: '🌸',
  fruiting: '🍎',
};

const stageLabels: Record<PlantStage, string> = {
  seed: 'Семя',
  sprout: 'Росток',
  young: 'Молодое',
  mature: 'Взрослое',
  flowering: 'Цветение',
  fruiting: 'Плодоношение',
};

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
      <p className="text-yellow-300 mt-1">💡 {recommendationText}</p>
    </div>
  );
};

// Компонент симптомов с интерактивностью
const InteractivePlantSymptoms = ({ 
  diseases = [], 
  health = 100,
  onSymptomHover,
}: { 
  diseases: string[]; 
  health: number;
  onSymptomHover: (type: string | null) => void;
}) => {
  const hasPhytophthora = diseases.includes('phytophthora');
  const hasAphids = diseases.includes('aphids');
  const lowHealth = health < 50;
  const veryLowHealth = health < 30;

  return (
    <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
      {lowHealth && (
        <div 
          className="absolute inset-0 bg-yellow-300 mix-blend-multiply rounded-full cursor-help"
          onMouseEnter={() => onSymptomHover('yellowing')}
          onMouseLeave={() => onSymptomHover(null)}
        />
      )}
      {veryLowHealth && (
        <div 
          className="absolute inset-0 bg-brown-400/40 mix-blend-multiply rounded-full"
          onMouseEnter={() => onSymptomHover('wilting')}
          onMouseLeave={() => onSymptomHover(null)}
        />
      )}
      {hasPhytophthora && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-auto">
          <div 
            className="w-16 h-16 bg-brown-700/60 rounded-full blur-sm cursor-help"
            onMouseEnter={() => onSymptomHover('phytophthora')}
            onMouseLeave={() => onSymptomHover(null)}
          />
          <div 
            className="absolute w-10 h-10 bg-brown-800/70 rounded-full blur-sm top-1/3 left-1/4 cursor-help"
            onMouseEnter={() => onSymptomHover('phytophthora')}
            onMouseLeave={() => onSymptomHover(null)}
          />
          <div 
            className="absolute w-8 h-8 bg-brown-900/70 rounded-full blur-sm bottom-1/3 right-1/4 cursor-help"
            onMouseEnter={() => onSymptomHover('phytophthora')}
            onMouseLeave={() => onSymptomHover(null)}
          />
        </div>
      )}
      {hasAphids && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-auto">
          <div 
            className="w-32 h-32 bg-white/20 rounded-full border-2 border-white/30 border-dashed blur-[1px] cursor-help"
            onMouseEnter={() => onSymptomHover('aphids')}
            onMouseLeave={() => onSymptomHover(null)}
          />
          <div 
            className="absolute w-24 h-24 bg-white/10 rounded-full border border-white/20 border-dashed cursor-help"
            onMouseEnter={() => onSymptomHover('aphids')}
            onMouseLeave={() => onSymptomHover(null)}
          />
          <div 
            className="absolute w-40 h-0.5 bg-white/30 rotate-45 cursor-help"
            onMouseEnter={() => onSymptomHover('aphids')}
            onMouseLeave={() => onSymptomHover(null)}
          />
          <div 
            className="absolute w-40 h-0.5 bg-white/30 -rotate-45 cursor-help"
            onMouseEnter={() => onSymptomHover('aphids')}
            onMouseLeave={() => onSymptomHover(null)}
          />
          {[...Array(5)].map((_, i) => (
            <div 
              key={i}
              className="absolute w-2 h-2 bg-green-400 rounded-full cursor-help"
              style={{ top: `${20 + Math.random() * 60}%`, left: `${20 + Math.random() * 60}%` }}
              onMouseEnter={() => onSymptomHover('aphids')}
              onMouseLeave={() => onSymptomHover(null)}
            />
          ))}
        </div>
      )}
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

export const PlantDisplay = ({ 
  stage, 
  progress, 
  variety, 
  diseases = [], 
  health = 100, 
  className = '',
  interactive = false,
  showLabels = true, // ✅ по умолчанию показываем
}: PlantDisplayProps) => {
  const varietyImages = variety ? plantStageImagesByVariety[variety] : null;
  const images = varietyImages || plantStageImages;
  const imageSrc = images[stage];

  const emoji = stageEmojis[stage] || '🌱';
  const label = stageLabels[stage] || '';
  const scale = 0.6 + (progress / 100) * 0.6;

  const [hoveredSymptom, setHoveredSymptom] = useState<string | null>(null);
  const [isHovered, setIsHovered] = useState(false);

  const level = useGameStore((state) => state.profile.level);
  const currentSymptom = hoveredSymptom && symptomDescriptions[hoveredSymptom];

  return (
    <div 
      className={`flex flex-col items-center ${className}`}
      onMouseEnter={() => interactive && setIsHovered(true)}
      onMouseLeave={() => {
        setIsHovered(false);
        setHoveredSymptom(null);
      }}
    >
      <AnimatePresence mode="wait">
        <motion.div
          key={stage}
          initial={{ scale: 0.8, opacity: 0, rotate: -5 }}
          animate={{ scale: isHovered && interactive ? scale * 1.1 : scale, opacity: 1, rotate: 0 }}
          exit={{ scale: 1.2, opacity: 0, rotate: 5 }}
          transition={{
            duration: 0.6,
            ease: [0.43, 0.13, 0.23, 0.96],
          }}
          className="relative w-48 h-48 flex items-center justify-center"
        >
          <ImageWithFallback
            src={imageSrc}
            fallback={<span className="text-8xl">{emoji}</span>}
            className="w-full h-full object-contain select-none"
            alt={label}
          />
          {interactive ? (
            <InteractivePlantSymptoms 
              diseases={diseases} 
              health={health}
              onSymptomHover={setHoveredSymptom}
            />
          ) : (
            <PlantSymptoms diseases={diseases} health={health} />
          )}

          {interactive && hoveredSymptom && currentSymptom && (
            <SymptomTooltip
              visible={true}
              title={currentSymptom.title}
              description={currentSymptom.description}
              recommendation={currentSymptom.recommendation}
              level={level}
            />
          )}
        </motion.div>
      </AnimatePresence>

      {/* ✅ Подписи показываем только если showLabels = true */}
      {showLabels && (
        <>
          <motion.h2
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-xl font-semibold text-green-700 mt-2"
          >
            {label}
          </motion.h2>

          {health !== undefined && (
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.3 }}
              className="text-sm text-gray-600"
            >
              ❤️ {Math.round(health)}%
            </motion.p>
          )}

          {diseases.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="text-xs text-red-500 mt-1"
            >
              ⚠️ {diseases.join(', ')}
            </motion.div>
          )}
        </>
      )}
    </div>
  );
};

// Обычный компонент симптомов (без интерактивности) – используется в списке
const PlantSymptoms = ({ diseases = [], health = 100 }: { diseases: string[]; health: number }) => {
  const hasPhytophthora = diseases.includes('phytophthora');
  const hasAphids = diseases.includes('aphids');
  const lowHealth = health < 50;
  const veryLowHealth = health < 30;

  return (
    <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
      {lowHealth && (
        <div className="absolute inset-0 bg-yellow-300 mix-blend-multiply rounded-full" />
      )}
      {veryLowHealth && (
        <div className="absolute inset-0 bg-brown-400/40 mix-blend-multiply rounded-full" />
      )}
      {hasPhytophthora && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-16 h-16 bg-brown-700/60 rounded-full blur-sm" />
          <div className="absolute w-10 h-10 bg-brown-800/70 rounded-full blur-sm top-1/3 left-1/4" />
          <div className="absolute w-8 h-8 bg-brown-900/70 rounded-full blur-sm bottom-1/3 right-1/4" />
        </div>
      )}
      {hasAphids && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-32 h-32 bg-white/20 rounded-full border-2 border-white/30 border-dashed blur-[1px]" />
          <div className="absolute w-24 h-24 bg-white/10 rounded-full border border-white/20 border-dashed" />
          <div className="absolute w-40 h-0.5 bg-white/30 rotate-45" />
          <div className="absolute w-40 h-0.5 bg-white/30 -rotate-45" />
          {[...Array(5)].map((_, i) => (
            <div key={i} className="absolute w-2 h-2 bg-green-400 rounded-full" 
              style={{ top: `${20 + Math.random() * 60}%`, left: `${20 + Math.random() * 60}%` }} />
          ))}
        </div>
      )}
    </div>
  );
};

export default PlantDisplay;