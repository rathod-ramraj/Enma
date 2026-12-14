import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const apiProxyConfig = {
  '/enma-api': {
    target: 'https://api.enma.lol',
    changeOrigin: true,
    secure: true,
    rewrite: (path) => path.replace(/^\/enma-api/, ''),
    configure: (proxy) => {
      proxy.on('proxyReq', (proxyReq) => {
        proxyReq.setHeader('Origin', 'https://www.enma.lol');
        proxyReq.setHeader('Referer', 'https://www.enma.lol/');
      });
    },
  },
};

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: apiProxyConfig,
  },
  preview: {
    port: 4173,
    proxy: apiProxyConfig,
  },
});
