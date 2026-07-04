import axios from 'axios';

// Базовый URL твоего бэкенда (замени на реальный)
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

export const axiosInstance = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Интерцептор для добавления initData в заголовки
axiosInstance.interceptors.request.use((config) => {
  // Получаем initData из Telegram WebApp (если доступно)
  const tg = (window as any).Telegram?.WebApp;
  const initData = tg?.initData || '';

  if (initData) {
    config.headers['initData'] = initData;
  }

  return config;
});

export default axiosInstance;