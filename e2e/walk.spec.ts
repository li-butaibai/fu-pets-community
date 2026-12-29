import { test, expect, type Page } from '@playwright/test'
import { login } from './helpers'

/**
 * 约遛 E2E（MSW 自包含，不依赖本地后端）。
 * 种子（见 mocks/handlers.ts）：walk 1 RECRUITING（发起旺财 id=1/admin，深圳湾公园）；
 * walk 2 SUCCESS（发起球球 id=3/user，莲花山，dateTime 2099 窗口外）；
 * walk 3 EXPIRED（发起旺财 id=1，人才公园）。
 * 导航走侧栏「约遛」菜单（等价真实用户操作，避免 pushState 与 MSW 接管竞态）。
 */
const USER_DOG = {
  id: 3,
  nickname: '球球',
  species: 'DOG',
  breed: '泰迪',
  avatarUrl: '/default-pet.png',
}

const ADMIN_DOG = {
  id: 1,
  nickname: '旺财',
  species: 'DOG',
  breed: '柯基',
  avatarUrl: '/default-pet.png',
}

async function setCurrentPet(page: Page, pet: typeof USER_DOG): Promise<void> {
  await page.evaluate((value) => {
    localStorage.setItem(
      'fu-pets-community:current-pet',
      JSON.stringify({ value, expiresAt: null }),
    )
  }, pet)
}

async function goToWalk(page: Page): Promise<void> {
  await page.locator('.layout__aside').getByText('约遛', { exact: true }).click()
  await expect(page).toHaveURL(/\/walk$/)
  await expect(page.locator('[data-test="walk-card"]').first()).toBeVisible()
}

async function pickOption(page: Page, text: string): Promise<void> {
  await page
    .locator('.el-select-dropdown__item:visible')
    .filter({ hasText: new RegExp(`^${text}$`) })
    .click()
}

test('约遛列表渲染卡片，狗用户可见发起邀约入口', async ({ page }) => {
  await page.goto('/')
  await setCurrentPet(page, ADMIN_DOG)
  await login(page, 'admin', '123456')
  await goToWalk(page)

  await expect(page.locator('[data-test="walk-create"]')).toBeVisible()
  await expect(page.locator('[data-test="walk-card"]').first()).toContainText('旺财')
})

test('发起邀约：填表提交后回列表出现新卡片', async ({ page }) => {
  await page.goto('/')
  await setCurrentPet(page, ADMIN_DOG)
  await login(page, 'admin', '123456')
  await goToWalk(page)

  await page.locator('[data-test="walk-create"]').click()
  await expect(page).toHaveURL(/\/walk\/create$/)

  const dateInput = page.getByPlaceholder('请选择日期时间')
  await dateInput.click()
  await dateInput.fill('2026-12-29 15:00:00')
  await dateInput.press('Enter')
  await page.locator('[data-test="walk-city"]').click()
  await pickOption(page, '深圳市')
  await page.locator('[data-test="walk-district"]').click()
  await pickOption(page, '南山区')
  await page.locator('[data-test="walk-location"]').fill('大运公园')
  await page.locator('[data-test="walk-note"]').fill('测试遛狗局')

  await page.locator('[data-test="walk-submit"]').click()
  await expect(page).toHaveURL(/\/walk$/)
  await expect(
    page.locator('[data-test="walk-card"]').filter({ hasText: '测试遛狗局' }),
  ).toBeVisible()
})

test('普通用户宠物报名招募中邀约 → 状态变待确认', async ({ page }) => {
  await page.goto('/')
  await setCurrentPet(page, USER_DOG)
  await login(page, 'user', '123456')
  await goToWalk(page)

  const card = page.locator('[data-test="walk-card"]').filter({ hasText: '深圳湾公园' })
  await expect(card).toContainText('招募中')
  await card.locator('[data-test="signup"]').click()
  await expect(card).toContainText('待确认')
})

test('详情页发留言 → 留言追加可见', async ({ page }) => {
  await page.goto('/')
  await setCurrentPet(page, USER_DOG)
  await login(page, 'user', '123456')
  await goToWalk(page)

  await page
    .locator('[data-test="walk-card"]')
    .filter({ hasText: '深圳湾公园' })
    .locator('[data-test="detail"]')
    .click()
  await expect(page).toHaveURL(/\/walk\/1$/)

  await page.locator('[data-test="walk-message-input"]').fill('公园东门见～')
  await page.locator('[data-test="walk-message-send"]').click()
  await expect(page.locator('[data-test="walk-detail"]')).toContainText('公园东门见～')
})

test('组局成功但窗口外点签到 → 提示不在签到窗口内', async ({ page }) => {
  await page.goto('/')
  await setCurrentPet(page, USER_DOG)
  await login(page, 'user', '123456')
  await goToWalk(page)

  await page
    .locator('[data-test="walk-card"]')
    .filter({ hasText: '莲花山' })
    .locator('[data-test="checkin"]')
    .click()
  await expect(page.getByText('不在签到窗口内')).toBeVisible()
})
