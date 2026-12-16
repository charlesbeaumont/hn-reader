import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';
import path from 'node:path';

export default defineConfig({
  root: path.resolve(import.meta.dirname, 'dev'),
  plugins: [
    tailwindcss(),
    {
      name: 'redirect-root-to-workbench',
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          if (req.url === '/' || req.url === '') {
            res.statusCode = 302;
            res.setHeader('Location', '/workbench.html');
            res.end();
            return;
          }
          next();
        });
      },
    },
  ],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, 'src'),
      '@fixtures': path.resolve(import.meta.dirname, 'fixtures'),
    },
  },
  server: {
    port: 4173,
    strictPort: true,
    proxy: {
      '/hn-proxy': {
        target: 'https://news.ycombinator.com',
        changeOrigin: true,
        rewrite: (p) => p.replace(/^\/hn-proxy/, ''),
      },
    },
    fs: {
      allow: [import.meta.dirname],
    },
  },
  build: {
    rollupOptions: {
      input: path.resolve(import.meta.dirname, 'dev/workbench.html'),
    },
  },
});
