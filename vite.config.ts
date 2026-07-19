import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Electron loads dist/index.html directly from disk in production, so
// relative asset paths (base: './') are required — absolute paths ('/...')
// would 404 when there's no server.
export default defineConfig({
  plugins: [react()],
  base: './',
  build: {
    outDir: 'dist'
  }
});
