import { defineConfig } from 'vite';
import { devvit } from '@devvit/start/vite';

export default defineConfig({
  plugins: [
    devvit({
      client: {
        build: {
          chunkSizeWarningLimit: 2000,
          // Phaser bundles produce huge sourcemaps that time out on Devvit upload.
          sourcemap: false,
          // Avoid OneDrive file-lock errors during watch rebuilds.
          emptyOutDir: false,
        },
      },
      server: {
        build: {
          sourcemap: false,
          emptyOutDir: false,
        },
      },
    }),
  ],
});
