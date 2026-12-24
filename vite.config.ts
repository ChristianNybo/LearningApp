import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

export default defineConfig(({ mode }) => {
  // `npm run build:single` packs the whole game into one HTML file.
  const isSingle = mode === 'single';
  return {
    plugins: [react(), tailwindcss(), isSingle && viteSingleFile()],
    build: {
      outDir: isSingle ? 'dist-single' : 'dist',
      // three.js alone exceeds the default 500 kB warning threshold.
      chunkSizeWarningLimit: 1200,
    },
  };
});
