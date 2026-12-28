import { test, expect, type Page } from '@playwright/test'
import { login } from './helpers'

/**
 * 后台管理 E2E（MSW 自包含，不依赖本地后端）。
 * 种子（见 mocks/handlers.ts）：宠物 1 旺财/2 糯米/4 审查猫 属 admin(id=1)，3 球球 属 user(id=2)；
 * 约遛 1 周末公园遛狗局(RECRUITING, 发起旺财→admin)、2 晨跑遛狗·工作日(SUCCESS, 发起球球→user)、3 夜跑遛狗局(EXPIRED)。
 * 导航走侧栏「后台管理」子菜单（等价真实用户操作，避免 page.goto 硬刷新与 MSW 接管竞态，见 walk.spec 注释）。
 */

async function openAdminChild(page: Page, child: string): Promise<void> {
  await page.locator('.layout__aside').getByText('后台管理', { exact: true }).click()
  await page.locator('.layout__aside').getByText(child, { exact: true }).click()
}

async function goAdminPets(page: Page): Promise<void> {
  await openAdminChild(page, '宠物管理')
  await expect(page).toHaveURL(/\/admin\/pets$/)
  await expect(page.locator('[data-test="admin-pets"]')).toBeVisible()
}

async function goAdminWalks(page: Page): Promise<void> {
  await openAdminChild(page, '约遛管理')
  await expect(page).toHaveURL(/\/admin\/walks$/)
  await expect(page.locator('[data-test="admin-walks"]')).toBeVisible()
}

async function pickOption(page: Page, text: string): Promise<void> {
  await page
    .locator('.el-select-dropdown__item:visible')
    .filter({ hasText: new RegExp(`^${text}$`) })
    .click()
}

test('管理员后台宠物管理：列表渲染 + 用户名检索过滤', async ({ page }) => {
  await login(page, 'admin', '123456')
  await goAdminPets(page)

  const table = page.locator('[data-test="admin-pets"]')
  await expect(table).toContainText('旺财')
  await expect(table).toContainText('admin /')
  await expect(table).toContainText('正常')

  await page.locator('[data-test="admin-pets-search"]').fill('user')
  await page.locator('[data-test="admin-pets-submit"]').click()
  await expect(table).toContainText('球球')
  await expect(table).not.toContainText('旺财')
})

test('管理员按种类筛选宠物', async ({ page }) => {
  await login(page, 'admin', '123456')
  await goAdminPets(page)

  await page.locator('[data-test="admin-pets-species"]').click()
  await pickOption(page, '猫')
  await page.locator('[data-test="admin-pets-submit"]').click()

  const table = page.locator('[data-test="admin-pets"]')
  await expect(table).toContainText('糯米')
  await expect(table).not.toContainText('旺财')
})

test('管理员后台约遛管理：列表渲染 + 发起人解析 + 状态筛选', async ({ page }) => {
  await login(page, 'admin', '123456')
  await goAdminWalks(page)

  const table = page.locator('[data-test="admin-walks"]')
  await expect(table).toContainText('周末公园遛狗局')
  await expect(table).toContainText('admin /')
  await expect(table).toContainText('招募中')

  await page.locator('[data-test="admin-walks-status"]').click()
  await pickOption(page, '组局成功')
  await page.locator('[data-test="admin-walks-submit"]').click()
  await expect(table).toContainText('晨跑遛狗 · 工作日')
  await expect(table).not.toContainText('周末公园遛狗局')
})

test('非管理员（普通用户）后台菜单不可见', async ({ page }) => {
  await login(page, 'user', '123456')
  await expect(page.locator('.layout__aside')).toBeVisible()
  await expect(page.locator('.layout__aside').getByText('后台管理', { exact: true })).toHaveCount(0)
})
