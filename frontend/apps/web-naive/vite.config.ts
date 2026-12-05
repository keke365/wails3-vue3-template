import { fileURLToPath } from 'node:url';
import { defineConfig } from '@vben/vite-config';
import wails from '@wailsio/runtime/plugins/vite';
export default defineConfig(() => {
  const backend = `http://${process.env.WAILS_SERVER_HOST || '127.0.0.1'}:${process.env.WAILS_SERVER_PORT || '8080'}`;
  return {
    application: { nitroMock: false, pwa: false, archiver: false, devtools: false, print: false },
    vite: {
      plugins: [wails(fileURLToPath(new URL('../../bindings', import.meta.url)))],
      resolve: { alias: { '@bindings': fileURLToPath(new URL('../../bindings', import.meta.url)) } },
      build: { outDir: '../../dist', emptyOutDir: true },
      server: { host: '127.0.0.1', port: Number(process.env.WAILS_VITE_PORT || 9245), strictPort: true,
        proxy: { '/wails': { target: backend, ws: true }, '/api': { target: backend }, '/teletool': { target: backend } } },
    },
  };
});
