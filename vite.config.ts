import { fileURLToPath, URL } from 'node:url'
import { defineConfig, loadEnv } from 'vite'
import type { Plugin } from 'vite'
import vue from '@vitejs/plugin-vue'
import AutoImport from 'unplugin-auto-import/vite'
import Components from 'unplugin-vue-components/vite'
import { ElementPlusResolver } from 'unplugin-vue-components/resolvers'
import tailwindcss from '@tailwindcss/vite'
import { visualizer } from 'rollup-plugin-visualizer'
import { compression } from 'vite-plugin-compression2'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')

  const sourcemapValue = env.VITE_SOURCEMAP as 'true' | 'false' | 'hidden' | undefined
  const sourcemap = sourcemapValue === 'hidden' ? 'hidden' : sourcemapValue === 'true'

  // Strip console/debugger calls in production builds (driven by VITE_DROP_CONSOLE).
  const dropConsole = (): Plugin => ({
    name: 'vite:drop-console',
    apply: 'build',
    enforce: 'pre',
    transform(code, id) {
      if (env.VITE_DROP_CONSOLE !== 'true') return
      if (!/\.(ts|js|vue)$/.test(id) || id.includes('node_modules')) return
      // Match single-line console calls whose arguments contain no nested parentheses.
      return code.replace(/console\.(?:log|debug|info|warn)\s*\([^)]*\)\s*;?/g, '')
    },
  })

  return {
    base: env.VITE_CDN_URL || '/',
    plugins: [
      vue(),
      tailwindcss(),
      AutoImport({
        imports: ['vue', 'vue-router', 'pinia'],
        resolvers: [ElementPlusResolver()],
        dts: 'types/auto-imports.d.ts',
      }),
      Components({
        dirs: ['src/components'],
        resolvers: [ElementPlusResolver()],
        dts: 'types/components.d.ts',
      }),
      dropConsole(),
      ...(process.env.ANALYZE === 'true'
        ? [visualizer({ filename: 'stats.html', gzipSize: true, brotliSize: true, open: false })]
        : []),
      compression({ threshold: 10240 }),
    ],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    css: {
      preprocessorOptions: {
        scss: {
          additionalData: `@use "@/assets/styles/variables.scss" as *;`,
        },
      },
    },
    server: {
      host: '127.0.0.1',
      port: 5173,
      proxy: {
        '/api': {
          target: 'http://127.0.0.1:8080',
          changeOrigin: true,
        },
        '/uploads': {
          target: 'http://127.0.0.1:8080',
          changeOrigin: true,
        },
      },
    },
    build: {
      sourcemap,
      target: 'es2020',
      rollupOptions: {
        output: {
          codeSplitting: {
            groups: [
              { name: 'vue-vendor', test: /node_modules[\\/](vue|vue-router|pinia)[\\/]/ },
              { name: 'ui-vendor', test: /node_modules[\\/]element-plus[\\/]/ },
              { name: 'http-vendor', test: /node_modules[\\/]axios[\\/]/ },
            ],
          },
        },
      },
    },
  }
})
