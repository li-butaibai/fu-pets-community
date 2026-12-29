import { test, expect, type Page } from '@playwright/test'
import { login } from './helpers'

/**
 * 宠物大厅 E2E（MSW 自包含，不依赖本地后端）。
 * 种子：user(id=2) 名下球球(id=3, DOG)；admin(id=1) 名下旺财(id=1, DOG)、糯米(id=2, CAT)。
 * 频道列表按账号归属推导 defaultVisible（user 养狗 → 狗狗频道默认可见，猫猫/其他需订阅）。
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

test('首页显示频道标签，默认落在推荐频道并展示推荐动态（带推荐·探索标记）', async ({ page }) => {
  await login(page, 'user', '123456')

  await expect(page.locator('[data-test="tab-RECOMMEND"]')).toHaveText(/推荐/)
  await expect(page.locator('[data-test="tab-FOLLOW"]')).toHaveText(/关注/)
  await expect(page.locator('[data-test="tab-SPECIES-DOG"]')).toHaveText(/狗狗频道/)
  await expect(page.locator('[data-test="tab-SPECIES-CAT"]')).toHaveText(/猫猫频道/)
  await expect(page.locator('[data-test="feed-list"]')).toContainText('糯米')
  await expect(page.locator('[data-test="post-badge"]').first()).toHaveText('推荐·探索')
})

test('关注频道显示已关注宠物的动态', async ({ page }) => {
  await page.goto('/')
  await setCurrentPet(page)
  await login(page, 'user', '123456')

  // 球球关注旺财(1)
  await gotoPath(page, '/pets/1')
  const follow = page.locator('[data-test="follow"]')
  await follow.click()
  await expect(follow).toHaveText('已关注')

  await gotoPath(page, '/hall')
  await page.locator('[data-test="tab-FOLLOW"]').click()

  await expect(page.locator('[data-test="feed-list"]')).toContainText('旺财')
})

test('未订阅类型频道显示关注频道，订阅后展示动态，取消后回退', async ({ page }) => {
  await login(page, 'user', '123456')

  await page.locator('[data-test="tab-SPECIES-CAT"]').click()
  await expect(page.getByText('你还没有订阅猫猫频道')).toBeVisible()

  await page.locator('[data-test="channel-subscribe"]').click()
  await expect(page.locator('[data-test="feed-list"]')).toContainText('糯米')

  await page.locator('[data-test="channel-unsubscribe"]').click()
  await expect(page.getByText('你还没有订阅猫猫频道')).toBeVisible()
})

test('大厅卡片点赞/关注直接生效并高亮，无需跳详情', async ({ page }) => {
  await page.goto('/')
  await setCurrentPet(page)
  await login(page, 'user', '123456')

  // 推荐频道第一张卡是糯米(id=2)的动态
  await expect(page.locator('[data-test="feed-list"]')).toContainText('糯米')

  const like = page.locator('[data-test="like"]').first()
  await like.click()
  await expect(like).toHaveClass(/post__action--liked/)

  const follow = page.locator('[data-test="follow"]').first()
  await follow.click()
  await expect(follow).toHaveText('已关注')

  // 取消关注恢复「关注」
  await follow.click()
  await expect(follow).toHaveText('关注')
})
