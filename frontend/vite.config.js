import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    headers: {
      'Cross-Origin-Opener-Policy': 'same-origin-allow-popups',
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'router-state': ['react-router', 'react-redux', '@reduxjs/toolkit'],
          'socket-vendor': ['socket.io-client', 'axios'],
          'ui-vendor': ['lucide-react', 'sonner', '@react-oauth/google'],
        },
      },
    },
  },
});
