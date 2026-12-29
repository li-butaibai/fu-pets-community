import { test, expect, type Page } from '@playwright/test'
import { login } from './helpers'

/**
 * 档案页他人视角与拉黑：旺财(id=1)/糯米(id=2) 归 admin；普通用户 user 名下球球(id=3)。
 * 用 user 打开 admin 的宠物档案即他人视角（只读 + 关注/拉黑）；admin 打开自己的档案仍为主人视角。
 * 关注为宠物级（S06），「拉黑后关注被 40001 拦截」用例先设球球为当前宠物再触发关注。
 * 用 history.pushState + popstate 走客户端路由，避免硬刷新与 MSW 接管竞态（同 social-base）。
 */
async function gotoPet(page: Page, id: number): Promise<void> {
  await page.evaluate((petId) => {
    window.history.pushState({}, '', `/pets/${petId}`)
    window.dispatchEvent(new PopStateEvent('popstate'))
  }, id)
  await expect(page).toHaveURL(new RegExp(`/pets/${id}$`))
}

const USER_CURRENT_PET = {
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
  }, USER_CURRENT_PET)
}

test('他人视角：非主人只见关注/拉黑，无编辑/删除/设为当前', async ({ page }) => {
  await login(page, 'user', '123456')
  await gotoPet(page, 1)

  await expect(page.locator('[data-test="pet-name"]')).toHaveText('旺财')
  await expect(page.locator('[data-test="follow"]')).toBeVisible()
  await expect(page.locator('[data-test="block"]')).toBeVisible()
  await expect(page.getByRole('button', { name: '编辑', exact: true })).toHaveCount(0)
  await expect(page.getByRole('button', { name: '删除', exact: true })).toHaveCount(0)
  await expect(page.getByRole('button', { name: '设为当前宠物' })).toHaveCount(0)
})

test('主人视角：自己的档案仍见编辑/删除，无拉黑', async ({ page }) => {
  await login(page, 'admin', '123456')
  await gotoPet(page, 1)

  await expect(page.getByRole('button', { name: '编辑', exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: '删除', exact: true })).toBeVisible()
  await expect(page.locator('[data-test="block"]')).toHaveCount(0)
})

test('宠物级拉黑成功后出现「解除拉黑」，解除后回落「拉黑」', async ({ page }) => {
  await login(page, 'user', '123456')
  await gotoPet(page, 1)

  await page.locator('[data-test="block"]').click()
  await page.getByText('宠物级拉黑').click()
  await expect(page.locator('[data-test="unblock"]')).toBeVisible()

  await page.locator('[data-test="unblock"]').click()
  await expect(page.locator('[data-test="block"]')).toBeVisible()
})

test('拉黑后点「关注」被拦截并提示「无法互动该宠物」', async ({ page }) => {
  await page.goto('/')
  await setCurrentPet(page)
  await login(page, 'user', '123456')
  await gotoPet(page, 1)

  await page.locator('[data-test="block"]').click()
  await page.getByText('宠物级拉黑').click()
  await expect(page.locator('[data-test="unblock"]')).toBeVisible()

  await page.locator('[data-test="follow"]').click()
  await expect(page.getByText('无法互动该宠物')).toBeVisible()
})
