import { test, expect, type Page } from '@playwright/test'
import { login } from './helpers'

/**
 * 关注 E2E（MSW 自包含，不依赖本地后端）。
 * 种子：user(id=2) 名下球球(id=3)；admin(id=1) 名下旺财(id=1, 无需审核)、糯米(id=2)、审查猫(id=4, 关注需审核)。
 * 用 user 设球球为当前宠物，关注 admin 的宠物；关注/取消/已申请状态按会话内 follow 状态推导。
 * 用 history.pushState + popstate 走客户端路由，避免硬刷新与 MSW 接管竞态（同 social-base）。
 */
const CURRENT_PET = {
  id: 3,
  nickname: '球球',
  species: 'DOG',
  breed: '泰迪',
  avatarUrl: '/default-pet.png',
}

async function setCurrentPet(page: Page): Promise<void> {
  await page.evaluate((pet) => {
    localStorage.setItem(
      'fu-pets-community:current-pet',
      JSON.stringify({ value: pet, expiresAt: null }),
    )
  }, CURRENT_PET)
}

async function gotoPath(page: Page, path: string): Promise<void> {
  await page.evaluate((p) => {
    window.history.pushState({}, '', p)
    window.dispatchEvent(new PopStateEvent('popstate'))
  }, path)
  await expect(page).toHaveURL(new RegExp(`${path}$`))
}

test('关注默认目标→已关注，再点取消→关注', async ({ page }) => {
  await page.goto('/')
  await setCurrentPet(page)
  await login(page, 'user', '123456')

  await gotoPath(page, '/pets/1')
  const follow = page.locator('[data-test="follow"]')
  await expect(follow).toHaveText('关注')

  await follow.click()
  await expect(follow).toHaveText('已关注')

  await follow.click()
  await expect(follow).toHaveText('关注')
})

test('需审核目标点关注→已申请', async ({ page }) => {
  await page.goto('/')
  await setCurrentPet(page)
  await login(page, 'user', '123456')

  await gotoPath(page, '/pets/4')
  const follow = page.locator('[data-test="follow"]')
  await follow.click()
  await expect(follow).toHaveText('已申请')
  await expect(follow).toBeDisabled()
})

test('我的关注列表：进列表点「已关注」取消后移除', async ({ page }) => {
  await page.goto('/')
  await setCurrentPet(page)
  await login(page, 'user', '123456')

  // 先关注旺财(1)，再进「我的关注」
  await gotoPath(page, '/pets/1')
  await page.locator('[data-test="follow"]').click()
  await expect(page.locator('[data-test="follow"]')).toHaveText('已关注')

  await gotoPath(page, '/me')
  await expect(page.locator('[data-test="my-following"]')).toBeVisible()
  await page.locator('[data-test="my-following"]').click()
  await expect(page).toHaveURL(/\/me\/following$/)

  await expect(page.locator('[data-test="follow-item"]')).toHaveCount(1)
  await expect(page.locator('[data-test="follow-item"]').first()).toContainText('旺财')

  await page.locator('[data-test="unfollow"]').first().click()
  await expect(page.locator('[data-test="follow-item"]')).toHaveCount(0)
})
