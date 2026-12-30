import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // По дате сборки видно, у какой версии игры нашлась ошибка
  define: { __BUILD__: JSON.stringify(new Date().toISOString().slice(0, 16).replace('T', ' ')) },
  // Библиотеки меняются редко: отдельными файлами они не загружаются заново после каждого обновления игры
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'react', test: /node_modules[\\/](react|react-dom|scheduler|react-router|react-router-dom|zustand|@twa-dev)[\\/]/ },
            { name: 'motion', test: /node_modules[\\/](framer-motion|motion-dom|motion-utils)[\\/]/ },
          ],
        },
      },
    },
  },
  // При разработке игра и сервер работают на разных портах
  server: { proxy: { '/api': 'http://127.0.0.1:3000' } },
})
