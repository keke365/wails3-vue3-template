import { fileURLToPath } from 'node:url'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vitest/config'
export default defineConfig({
  plugins: [vue()],
  test: { environment: 'happy-dom', include: ['apps/web-naive/src/**/*.test.ts'] },
  resolve: {
    alias: {
      '#': fileURLToPath(new URL('./apps/web-naive/src', import.meta.url)),
      '@bindings': fileURLToPath(new URL('./bindings', import.meta.url)),
    },
  },
})
