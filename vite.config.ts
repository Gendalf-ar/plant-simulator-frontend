import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // По дате сборки видно, у какой версии игры нашлась ошибка
  define: { __BUILD__: JSON.stringify(new Date().toISOString().slice(0, 16).replace('T', ' ')) },
  // При разработке игра и сервер работают на разных портах
  server: { proxy: { '/api': 'http://127.0.0.1:3000' } },
})
