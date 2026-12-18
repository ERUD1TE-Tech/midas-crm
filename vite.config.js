import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  base: './',
  server: { port: 5174, open: false },
  test: { environment: 'jsdom', include: ['{src,server}/**/*.{test,spec}.{js,jsx,ts,tsx}'] },
  build: {
    cssCodeSplit: false,
    assetsInlineLimit: 100000000, // inline every bundler-seen asset as data URI
    rollupOptions: {
      output: {
        inlineDynamicImports: true, // force ONE js bundle (no code-split chunks)
        entryFileNames: 'app.js',
        assetFileNames: 'app.[ext]',
      },
    },
  },
});
