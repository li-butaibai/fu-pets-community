import { test, expect, type Page } from '@playwright/test'
import { login } from './helpers'

/**
 * 举报 E2E（MSW 自包含，不依赖本地后端）。
 * 种子：旺财 id=1 / 糯米 id=2 归 admin；post id=5 作者糯米 petId=2；walk 1 发起旺财 petId=1。
 * 用 user 登录（名下仅球球 id=3）打开上述对象即他人视角 / 非作者，均显示举报入口。
 * 提交走 POST /api/reports（msw 已返回成功），成功后提示「已受理」。
 * 用 history.pushState + popstate 走客户端路由，避免硬刷新与 MSW 接管竞态（同 post/block）。
 */
async function gotoPath(page: Page, path: string): Promise<void> {
  await page.evaluate((p) => {
    window.history.pushState({}, '', p)
    window.dispatchEvent(new PopStateEvent('popstate'))
  }, path)
  await expect(page).toHaveURL(new RegExp(`${path}$`))
}

async function submitReport(page: Page, reasonLabel: string): Promise<void> {
  await page.locator('[data-test="report"]').click()
  await expect(page.locator('[data-test="report-submit"]')).toBeVisible()
  await expect(page.locator('[data-test="report-submit"]')).toBeDisabled()
  await page.getByText(reasonLabel, { exact: true }).click()
  await expect(page.locator('[data-test="report-submit"]')).toBeEnabled()
  await page.locator('[data-test="report-submit"]').click()
}

const ACCEPTED = '举报已受理，管理员将在 24 小时内处理'

test('约遛详情举报：选原因提交后提示已受理', async ({ page }) => {
  await login(page, 'user', '123456')
  await gotoPath(page, '/walk/1')

  await submitReport(page, '垃圾广告')
  await expect(page.getByText(ACCEPTED)).toBeVisible()
})

test('宠物档案他人视角举报：选原因提交后提示已受理', async ({ page }) => {
  await login(page, 'user', '123456')
  await gotoPath(page, '/pets/1')

  await submitReport(page, '虚假信息')
  await expect(page.getByText(ACCEPTED)).toBeVisible()
})

test('动态详情非作者举报：选原因提交后提示已受理', async ({ page }) => {
  await login(page, 'user', '123456')
  await gotoPath(page, '/posts/5')

  await submitReport(page, '人身攻击')
  await expect(page.getByText(ACCEPTED)).toBeVisible()
})
