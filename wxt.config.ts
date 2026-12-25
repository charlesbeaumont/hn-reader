import { defineConfig } from 'wxt';
import tailwindcss from '@tailwindcss/vite';
import path from 'node:path';

export default defineConfig({
  srcDir: 'src',
  outDir: 'dist',
  entrypointsDir: path.resolve(import.meta.dirname, 'entrypoints'),
  publicDir: path.resolve(import.meta.dirname, 'public'),
  manifest: ({ browser }) => ({
    name: 'HN Reader',
    short_name: 'HN Reader',
    description:
      `Clean, fast${browser === 'safari' ? '' : ', keyboard-friendly'} reader for Hacker News with 19 themes, separate article/comment visited tracking, and color-coded collapsible threads.`,
    version: '0.2.0',
    homepage_url: 'https://github.com/charlesbeaumont/hn-reader',
    icons: {
      16: 'icon/16.png',
      32: 'icon/32.png',
      48: 'icon/48.png',
      128: 'icon/128.png',
    },
    action: {
      default_title: 'HN Reader',
      default_icon: {
        16: 'icon/16.png',
        32: 'icon/32.png',
        48: 'icon/48.png',
        128: 'icon/128.png',
      },
    },
    permissions: ['storage'],
    host_permissions: ['*://news.ycombinator.com/*'],
  }),
  vite: () => ({
    plugins: [tailwindcss()],
  }),
});
