import { test, expect, type Page } from '@playwright/test'

async function loginAsAdmin(page: Page): Promise<void> {
  await page.goto('/')
  await page.getByRole('button', { name: '登录', exact: true }).click()
  await expect(page.getByText('欢迎使用宠物社区管理后台')).toBeVisible()
}

test('登录页默认渲染', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByText('欢迎回来')).toBeVisible()
})

test('admin 登录进入仪表盘', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: '登录', exact: true }).click()
  await expect(page.getByText('欢迎使用宠物社区管理后台')).toBeVisible()
})

test('左侧菜单显示「系统配置」', async ({ page }) => {
  await loginAsAdmin(page)
  await expect(page.getByText('系统配置')).toBeVisible()
})

test('进入用户管理页', async ({ page }) => {
  await loginAsAdmin(page)
  await page.goto('/users')
  await expect(page).toHaveURL(/\/users$/)
})

test('进入角色管理页', async ({ page }) => {
  await loginAsAdmin(page)
  await page.goto('/roles')
  await expect(page).toHaveURL(/\/roles$/)
})

test('进入权限点管理页', async ({ page }) => {
  await loginAsAdmin(page)
  await page.goto('/permissions')
  await expect(page).toHaveURL(/\/permissions$/)
})

test('退出登录回到登录页', async ({ page }) => {
  await loginAsAdmin(page)
  await page.locator('.layout__user').hover()
  await page.getByText('退出登录').click()
  await expect(page).toHaveURL(/\/login$/)
})
