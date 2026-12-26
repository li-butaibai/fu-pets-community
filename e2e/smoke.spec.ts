import { test, expect } from '@playwright/test'

test('renders the login page by default', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('#app')).not.toBeEmpty()
  await expect(page.getByText('欢迎回来')).toBeVisible()
})

test('demo login navigates to the dashboard', async ({ page }) => {
  await page.goto('/')
  await page.getByText('一键演示登录').click()
  await expect(page.getByText('欢迎使用宠物社区管理后台')).toBeVisible()
})
