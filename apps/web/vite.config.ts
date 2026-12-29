import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';

export default defineConfig(({ mode }) => {
  const { API_PORT = '3000' } = loadEnv(mode, '../..', 'API_');

  return {
    plugins: [react(), tailwindcss()],
    server: {
      port: 5173,
      strictPort: true,
      // The browser uses one address for pages and API calls, so CORS is not needed.
      proxy: { '/api': `http://localhost:${API_PORT}` },
    },
    test: {
      environment: 'jsdom',
      include: ['src/**/*.spec.{ts,tsx}'],
      setupFiles: ['./src/test-setup.ts'],
    },
  };
});
