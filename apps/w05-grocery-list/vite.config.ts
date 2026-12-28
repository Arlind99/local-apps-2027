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
      registerType: 'prompt',
      manifest: {
        name: 'Smart Grocery List',
        short_name: 'Grocery List',
        description: 'Local-First PWA Smart Grocery List & Budget Tracker',
        theme_color: '#059669',
        background_color: '#09090b',
        display: 'standalone',
      },
    }),
  ],
});
