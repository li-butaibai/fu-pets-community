import { test, expect } from '@playwright/test'
import { login } from './helpers'

test('登录后首页为宠物大厅', async ({ page }) => {
  await login(page, 'admin', '123456')
  await expect(page.locator('.layout__aside').getByText('宠物大厅')).toBeVisible()
})

test('侧栏显示三入口与「管理员专属」分组（admin）', async ({ page }) => {
  await login(page, 'admin', '123456')

  const aside = page.locator('.layout__aside')
  await expect(aside.getByText('宠物大厅', { exact: true })).toBeVisible()
  await expect(aside.getByText('约遛', { exact: true })).toBeVisible()
  await expect(aside.getByText('我的', { exact: true })).toBeVisible()
  await expect(aside.getByText('管理员专属')).toBeVisible()
  await expect(aside.getByText('后台管理')).toBeVisible()
  await expect(aside.getByText('系统配置')).toBeVisible()
})

test('顶栏显示搜索框、通知铃铛与发布按钮', async ({ page }) => {
  await login(page, 'admin', '123456')

  await expect(page.getByPlaceholder('搜索宠物 / 动态 / 约遛')).toBeVisible()
  await expect(page.locator('[data-test="notify-bell"]')).toBeVisible()
  await expect(page.getByRole('button', { name: '发布', exact: true })).toBeVisible()
})

test('发布按钮进入发布页，通知铃铛进入通知页', async ({ page }) => {
  await login(page, 'admin', '123456')

  await page.getByRole('button', { name: '发布', exact: true }).click()
  await expect(page).toHaveURL(/\/publish$/)

  await page.locator('[data-test="notify-bell"]').click()
  await expect(page).toHaveURL(/\/notifications$/)
})

test('侧栏导航进入约遛与我的', async ({ page }) => {
  await login(page, 'admin', '123456')

  await page.locator('.layout__aside').getByText('约遛', { exact: true }).click()
  await expect(page).toHaveURL(/\/walk$/)

  await page.locator('.layout__aside').getByText('我的', { exact: true }).click()
  await expect(page).toHaveURL(/\/me$/)
})

test('普通用户看不到「管理员专属」，越权访问被 403', async ({ page }) => {
  await login(page, 'user', '123456')

  await expect(page.locator('.layout__aside').getByText('管理员专属')).toHaveCount(0)
  await expect(page.locator('.layout__aside').getByText('后台管理')).toHaveCount(0)

  // 客户端导航等价地址栏直达：走同一路由守卫；避免硬刷新与 MSW 接管竞态。
  await page.evaluate(() => {
    window.history.pushState({}, '', '/admin/pets')
    window.dispatchEvent(new PopStateEvent('popstate'))
  })
  await expect(page).toHaveURL(/\/403$/)
  await expect(page.getByText('403 无权限访问')).toBeVisible()
})
