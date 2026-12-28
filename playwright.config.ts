import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  // 串行跑避免并发浏览器 + 单 dev server 下的 MSW 竞态，保证 e2e 稳定可复现。
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: 'html',
  use: {
    baseURL: 'http://127.0.0.1:5173',
    trace: 'on-first-retry',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'pnpm dev --host 127.0.0.1 --port 5173 --strictPort',
    url: 'http://127.0.0.1:5173',
    reuseExistingServer: !process.env.CI,
    timeout: 120000,
    // E2E 自包含：用 MSW mock 提供登录/资料，不依赖本地后端（不改变 `pnpm dev` 默认的「MSW 关」）。
    env: { VITE_USE_MOCK: 'true' },
  },
})
