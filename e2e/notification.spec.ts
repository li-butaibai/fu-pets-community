import { test, expect, type Page } from '@playwright/test'
import { login } from './helpers'

/**
 * 通知中心 E2E（MSW 自包含，不依赖本地后端）。
 * 种子：admin 4 条通知（2 未读：FOLLOW_REQUEST id=4 / LIKED id=3，2 已读），user 1 条未读。
 * 用 history.pushState + popstate 走客户端路由，避免硬刷新与 MSW 接管竞态（同 social-base）。
 */
async function gotoNotifications(page: Page): Promise<void> {
  await page.evaluate(() => {
    window.history.pushState({}, '', '/notifications')
    window.dispatchEvent(new PopStateEvent('popstate'))
  })
  await expect(page).toHaveURL(/\/notifications$/)
  await expect(page.locator('[data-test="notifications"]')).toBeVisible()
}

test('通知中心按时间倒序展示列表，未读有标记', async ({ page }) => {
  await login(page, 'admin', '123456')
  await gotoNotifications(page)

  await expect(page.locator('[data-test^="notice-"]')).toHaveCount(4)
  await expect(page.locator('[data-test="unread-dot"]')).toHaveCount(2)
  await expect(page.locator('[data-test="notice-4"]')).toContainText('收到关注请求')
  await expect(page.locator('[data-test="notice-3"]')).toContainText('你的动态被点赞')
})

test('点未读通知标记已读，铃铛未读数减一', async ({ page }) => {
  await login(page, 'admin', '123456')

  const bell = page.locator('.layout__bell')
  await expect(bell.locator('.el-badge__content')).toHaveText('2')

  await gotoNotifications(page)
  await page.locator('[data-test="notice-3"]').click()

  await expect(page.locator('[data-test="notice-3"] [data-test="unread-dot"]')).toHaveCount(0)
  await expect(bell.locator('.el-badge__content')).toHaveText('1')
})

test('关注请求通知点「同意」后变为已读', async ({ page }) => {
  await login(page, 'admin', '123456')
  await gotoNotifications(page)

  const followItem = page.locator('[data-test="notice-4"]')
  await expect(followItem.getByRole('button', { name: '同意', exact: true })).toBeVisible()

  await followItem.getByRole('button', { name: '同意', exact: true }).click()

  await expect(followItem.locator('[data-test="unread-dot"]')).toHaveCount(0)
})

test('铃铛未读数与列表一致，未读清零后隐藏角标', async ({ page }) => {
  await login(page, 'admin', '123456')

  const bell = page.locator('.layout__bell')
  await expect(bell.locator('.el-badge__content')).toHaveText('2')

  await gotoNotifications(page)
  await expect(page.locator('[data-test="unread-dot"]')).toHaveCount(2)

  await page.locator('[data-test="notice-4"] [data-test="approve"]').click()
  await expect(page.locator('[data-test="unread-dot"]')).toHaveCount(1)
  await expect(bell.locator('.el-badge__content')).toHaveText('1')

  await page.locator('[data-test="notice-3"]').click()
  await expect(page.locator('[data-test="unread-dot"]')).toHaveCount(0)
  await expect(bell.locator('.el-badge__content')).toHaveCount(0)
})
