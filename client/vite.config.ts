import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // Прокси на бэкенд (PORT=8080). Пока бэкенд не поднят — dev-прокси вернёт 502,
    // и клиент упадёт на мок-фолбэк (useOrder → /mock/order.json).
    proxy: {
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: true,
      },
    },
  },
});
