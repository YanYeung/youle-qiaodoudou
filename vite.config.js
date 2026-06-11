import { defineConfig } from 'vite';

export default defineConfig({
  root: '.',
  publicDir: 'public',
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: false,
    minify: 'esbuild',
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['cropperjs'],
        },
      },
    },
  },
  worker: {
    format: 'es',
  },
  server: {
    port: 3000,
    open: true,
  },
});
