import { expect, type Page } from '@playwright/test'

/**
 * 等待 MSW service worker 接管当前页面。
 * 硬刷新后立刻发 /api 请求存在竞态：SW 未接管时请求会打到 Vite 代理（本地无后端）。
 * 等 SW active 且已 controller 后再做硬刷新导航，可确定性地命中 mock。
 */
export async function waitForMockReady(page: Page): Promise<void> {
  await page.waitForFunction(async () => {
    if (!('serviceWorker' in navigator)) return true
    const registration = await navigator.serviceWorker.getRegistration()
    return Boolean(registration?.active) && Boolean(navigator.serviceWorker.controller)
  })
}

export async function login(page: Page, username: string, password: string): Promise<void> {
  await page.goto('/')
  await page.getByPlaceholder('用户名').fill(username)
  await page.getByPlaceholder('密码').fill(password)
  await page.getByRole('button', { name: '登录', exact: true }).click()
  await expect(page).toHaveURL(/\/hall$/)
  await waitForMockReady(page)
}
