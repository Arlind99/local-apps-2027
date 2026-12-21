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
        name: '5-Minute Journal',
        short_name: '5-Minute Journal',
        theme_color: '#09090b',
        background_color: '#09090b',
        display: 'standalone',
      },
    }),
  ],
});
