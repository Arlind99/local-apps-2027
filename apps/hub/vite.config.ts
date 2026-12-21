import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: './',
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'Local Apps 2027',
        short_name: 'Local Apps',
        theme_color: '#09090b',
        background_color: '#09090b',
        display: 'standalone',
      },
    }),
  ],
});
