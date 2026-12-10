import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/node_modules/@mui/icons-material/')) return 'mui-icons';
          if (id.includes('/node_modules/@mui/')) return 'mui-core';
          if (id.includes('/node_modules/@emotion/')) return 'emotion';
          if (id.includes('/node_modules/react/')) return 'react-vendor';
        },
      },
    },
  },
  server: {
    host: '0.0.0.0',
    port: Number(process.env.WEB_PORT ?? 60207),
    strictPort: true,
    proxy: { '/api': { target: 'http://127.0.0.1:4000', changeOrigin: true } },
  },
});
