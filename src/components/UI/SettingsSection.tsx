import { m as motion } from 'framer-motion';
import type { ReactNode } from 'react';
import type { IconName } from '../../config/icons';
import { useUIStore } from '../../store/uiStore';
import type { Section } from '../../store/uiStore';
import { Icon } from './Icon';

// Эти части нельзя объявлять внутри страницы настроек: она обновляется раз в секунду,
// и тогда поля создавались бы заново, клавиатура закрывалась, а ползунок вырывался из-под пальца

export const SectionHeader = ({ section, icon, label, count }: { section: Section; icon: IconName; label: string; count?: number }) => {
  const isOpen = useUIStore((s) => s.isOpen(section));
  const toggleSection = useUIStore((s) => s.toggleSection);
  return (
    <motion.button
      whileTap={{ scale: 0.98 }}
      onClick={() => toggleSection(section)}
      aria-expanded={isOpen}
      className="w-full flex items-center justify-between p-3 text-left transition"
    >
      <span className="flex items-center gap-3 font-bold text-surface-800 dark:text-surface-100">
        <span className="tile w-12 h-12"><Icon name={icon} size="lg" /></span>
        {label}
        {count !== undefined && count > 0 && (
          <span className="text-xs bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 px-2 py-0.5 rounded-full">
            {count}
          </span>
        )}
      </span>
      <motion.span animate={{ rotate: isOpen ? 90 : -90 }} transition={{ duration: 0.2 }}>
        <Icon name="common.back" size="sm" />
      </motion.span>
    </motion.button>
  );
};

export const SectionContent = ({ section, children }: { section: Section; children: ReactNode }) => {
  const isOpen = useUIStore((s) => s.isOpen(section));
  return (
    <motion.div
      initial={false}
      animate={{ height: isOpen ? 'auto' : 0, opacity: isOpen ? 1 : 0 }}
      transition={{ duration: 0.25 }}
      style={{ overflow: 'hidden' }}
      inert={!isOpen}
    >
      <div className="p-3 bg-white dark:bg-surface-800 rounded-b-lg border border-surface-200 dark:border-surface-700 border-t-0">
        {children}
      </div>
    </motion.div>
  );
};
