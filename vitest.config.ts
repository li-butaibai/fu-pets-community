import { fileURLToPath, URL } from 'node:url'
import { defineConfig, mergeConfig } from 'vitest/config'
import viteConfig from './vite.config.ts'

export default defineConfig((env) => {
  const base = typeof viteConfig === 'function' ? viteConfig(env) : viteConfig
  return mergeConfig(base, {
    test: {
      environment: 'jsdom',
      include: ['src/**/*.spec.ts'],
      exclude: ['e2e/**', 'node_modules/**'],
      root: fileURLToPath(new URL('./', import.meta.url)),
      server: {
        deps: {
          inline: ['element-plus'],
        },
      },
      coverage: {
        provider: 'v8',
        reporter: ['text', 'html', 'lcov'],
        exclude: ['src/mocks/**', 'types/**', '**/*.d.ts', 'src/main.ts'],
      },
    },
  })
})
