import { defineConfig } from 'wxt';
import react from '@vitejs/plugin-react';

export default defineConfig({
  srcDir: 'src',
  publicDir: '../public',
  vite: () => ({
    plugins: [react()],
  }),
  manifest: {
    name: 'Tab Graveyard',
    description: 'Guilt-free tab management. Archive stale tabs with AI search and instant restore.',
    version: '1.0.0',
    permissions: [
      'tabs',
      'storage',
      'alarms',
      'notifications',
      'scripting',
      'offscreen',
      'unlimitedStorage',
    ],
    host_permissions: ['<all_urls>'],
    icons: {
      '16': 'icons/icon16.png',
      '32': 'icons/icon32.png',
      '48': 'icons/icon48.png',
      '128': 'icons/icon128.png',
    },
    action: {
      default_title: 'Tab Graveyard',
      default_icon: {
        '16': 'icons/icon16.png',
        '48': 'icons/icon48.png',
      },
    },
    content_security_policy: {
      extension_pages: "script-src 'self' 'wasm-unsafe-eval'; object-src 'self'",
    },
    web_accessible_resources: [
      {
        resources: ['models/*', '*.wasm', 'icons/*'],
        matches: ['<all_urls>'],
      },
    ],
  },
});
