// src/components/UI/Toast.tsx

import { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNotificationStore } from '../../store/notificationStore';
import { Icon } from './Icon';

const toastConfig = {
  success: { bg: 'bg-success', icon: 'common.success' },
  error: { bg: 'bg-danger', icon: 'common.error' },
  warning: { bg: 'bg-warning', icon: 'common.info' },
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

  return (
    <AnimatePresence>
      {visible && message && (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          transition={{ duration: 0.25 }}
          className="fixed top-4 left-1/2 transform -translate-x-1/2 z-50 px-4 py-2 rounded-xl shadow-lg text-white flex items-center gap-2"
          style={{ backgroundColor: type ? toastConfig[type]?.bg : '#333' }}
        >
          {type && <Icon name={toastConfig[type].icon as any} size="sm" />}
          <span>{message}</span>
        </motion.div>
      )}
    </AnimatePresence>
  );
};