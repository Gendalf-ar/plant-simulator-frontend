// src/components/Plant/PlantDisplay.tsx

import { motion, AnimatePresence } from 'framer-motion';
import type { PlantStage } from '../../types/plant';
import { plantStageImages, plantStageImagesByVariety } from '../../data/imagePaths';
import { ImageWithFallback } from '../UI/ImageWithFallback';

interface PlantDisplayProps {
  stage: PlantStage;
  progress: number;
  variety?: string;
  className?: string;
}

const stageEmojis: Record<PlantStage, string> = {
  seed: '🌰',
  sprout: '🌱',
  young: '🌿',
  mature: '🌳',
  flowering: '🌸',
  fruiting: '🍎',
};

export const PlantDisplay = ({ stage, progress, variety, className = '' }: PlantDisplayProps) => {
  const varietyImages = variety ? plantStageImagesByVariety[variety] : null;
  const images = varietyImages || plantStageImages;
  const imageSrc = images[stage];

  const emoji = stageEmojis[stage] || '🌱';

  const scale = 1 + (progress / 100) * 0.15;

  return (
    <div className={`flex flex-col items-center ${className}`}>
      <AnimatePresence mode="wait">
        <motion.div
          key={stage}
          initial={{ scale: 0.8, opacity: 0, rotate: -5 }}
          animate={{ scale, opacity: 1, rotate: 0 }}
          exit={{ scale: 1.2, opacity: 0, rotate: 5 }}
          transition={{
            duration: 0.6,
            ease: [0.43, 0.13, 0.23, 0.96],
          }}
          className="w-48 h-48 flex items-center justify-center relative"
        >
          <ImageWithFallback
            src={imageSrc}
            fallback={<span className="text-8xl">{emoji}</span>}
            className="w-full h-full object-contain select-none"
            alt="Растение"
          />
        </motion.div>
      </AnimatePresence>

      {/* ❌ Удалён заголовок со стадией */}
    </div>
  );
};

export default PlantDisplay;