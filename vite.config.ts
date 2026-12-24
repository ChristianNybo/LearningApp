import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // three.js alone exceeds the default 500 kB warning threshold.
  build: { chunkSizeWarningLimit: 1200 },
});
