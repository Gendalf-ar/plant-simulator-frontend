// src/components/UI/Toast.tsx

import { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNotificationStore } from '../../store/notificationStore';
import { Icon } from './Icon';

const toastConfig = {
  success: { bg: 'bg-green-500', icon: 'common.success' },
  error: { bg: 'bg-red-500', icon: 'common.error' },
  warning: { bg: 'bg-yellow-500', icon: 'common.info' },
  info: { bg: 'bg-blue-500', icon: 'common.info' },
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
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          transition={{ duration: 0.25 }}
          className={`fixed top-4 left-1/2 transform -translate-x-1/2 z-50 px-4 py-2 rounded-xl shadow-lg text-white flex items-center gap-2 ${config.bg}`}
          style={{ maxWidth: '90vw' }}
        >
          <Icon name={config.icon as any} size="sm" className="flex-shrink-0" />
          <span className="text-sm font-medium break-words">{message}</span>
        </motion.div>
      )}
    </AnimatePresence>
  );
};