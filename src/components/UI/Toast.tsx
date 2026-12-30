// src/components/UI/Toast.tsx

import { useEffect } from 'react';
import { m as motion, AnimatePresence } from 'framer-motion';
import { useNotificationStore } from '../../store/notificationStore';
import { Icon } from './Icon';

const toastConfig = {
  success: { bg: 'bg-primary-600', icon: 'common.success' },
  error: { bg: 'bg-danger', icon: 'common.error' },
  warning: { bg: 'bg-amber-700', icon: 'common.info' },
  info: { bg: 'bg-info', icon: 'common.info' },
};

export const Toast = () => {
  const { message, type, visible, hide } = useNotificationStore();

  useEffect(() => {
    if (visible) {
      const timer = setTimeout(() => {
        hide();
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [visible, hide]);

  if (!visible || !message) return null;

  const config = type ? toastConfig[type] : toastConfig.info;

  return (
    <AnimatePresence>
      {visible && message && (
        <motion.div
          initial={{ opacity: 0, x: '-50%', y: -20 }}
          animate={{ opacity: 1, x: '-50%', y: 0 }}
          exit={{ opacity: 0, x: '-50%', y: -20 }}
          transition={{ duration: 0.25 }}
          className={`fixed top-4 left-1/2 z-50 w-max pl-3 pr-4 py-2.5 rounded-2xl shadow-elevated text-white flex items-center gap-2 ${config.bg}`}
          style={{ maxWidth: '90vw' }}
        >
          <Icon name={config.icon as any} size="sm" className="flex-shrink-0" />
          <span className="text-sm font-medium break-words">{message}</span>
        </motion.div>
      )}
    </AnimatePresence>
  );
};