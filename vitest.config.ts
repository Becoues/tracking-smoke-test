import { defineConfig } from 'vitest/config'
import { fileURLToPath } from 'node:url'

export default defineConfig({
  resolve: {
    alias: {
      '@telescope': fileURLToPath(new URL('./telescope', import.meta.url)),
    },
  },
  test: {
    environment: 'node',
    include: ['test/**/*.test.ts'],
    // 默认只跑离线（hermetic）用例；真实上报的 live 用例需显式开启
    exclude: ['node_modules', 'test/live/**'],
    globals: false,
  },
})
