/// <reference types="vitest/config" />
import { defineConfig, loadEnv } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    // Set BASE_PATH when the app is served under a sub-path (see .env.example).
    base: env.BASE_PATH || '/',
    define: { __DALIL_VERSION__: JSON.stringify(process.env.npm_package_version ?? 'dev') },
    build: { target: 'es2022' },
    plugins: [
      VitePWA({
        registerType: 'autoUpdate',
        injectRegister: false,
        includeAssets: ['icon.svg'],
        manifest: {
          name: 'Dalil — assistant hors ligne',
          short_name: 'Dalil',
          description: 'Answers from local documents, even without internet.',
          lang: 'fr',
          // Splash screen and status bar of the installed app: sky and sand from tokens.css.
          theme_color: '#0b1026',
          background_color: '#0b1026',
          display: 'standalone',
          start_url: '.',
          icons: [{ src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }],
        },
        workbox: {
          // App shell only. Documents are synced into IndexedDB by the app,
          // so content updates never require a new service worker.
          globPatterns: ['**/*.{js,css,html,svg,webmanifest}'],
          globIgnores: ['knowledge/**'],
          navigateFallback: 'index.html',
          cleanupOutdatedCaches: true,
        },
      }),
    ],
    test: {
      environment: 'node',
      include: ['tests/**/*.test.ts'],
    },
  };
});
