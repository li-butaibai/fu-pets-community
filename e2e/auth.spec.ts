import { test, expect, type Page } from '@playwright/test'
import { login } from './helpers'

async function loginAsAdmin(page: Page): Promise<void> {
  await login(page, 'admin', '123456')
}

test('登录页默认渲染', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByText('欢迎回来')).toBeVisible()
})

test('admin 登录进入宠物大厅', async ({ page }) => {
  await loginAsAdmin(page)
})

test('左侧菜单显示「系统配置」', async ({ page }) => {
  await loginAsAdmin(page)
  await expect(page.locator('.layout__aside').getByText('系统配置')).toBeVisible()
})

test('进入用户管理页', async ({ page }) => {
  await loginAsAdmin(page)
  await page.goto('/system/users')
  await expect(page).toHaveURL(/\/system\/users$/)
})

test('进入角色管理页', async ({ page }) => {
  await loginAsAdmin(page)
  await page.goto('/system/perm/roles')
  await expect(page).toHaveURL(/\/system\/perm\/roles$/)
})

test('进入权限点管理页', async ({ page }) => {
  await loginAsAdmin(page)
  await page.goto('/system/perm/permissions')
  await expect(page).toHaveURL(/\/system\/perm\/permissions$/)
})

test('退出登录回到登录页', async ({ page }) => {
  await loginAsAdmin(page)
  await page.locator('.layout__user').hover()
  await page.getByText('退出登录').click()
  await expect(page).toHaveURL(/\/login$/)
})
