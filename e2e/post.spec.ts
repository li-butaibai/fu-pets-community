import { test, expect, type Page } from '@playwright/test'
import { login } from './helpers'

/**
 * 分享日常 E2E（MSW 自包含，不依赖本地后端）。
 * 种子：post id=5（作者糯米 petId=2，likeCount=32）；评论从空开始，按会话内累积。
 * 用 history.pushState + popstate 走客户端路由，避免硬刷新与 MSW 接管竞态（同 social-base）。
 */
const CURRENT_PET = {
  id: 1,
  nickname: '旺财',
  species: 'DOG',
  breed: '柯基',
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

test('发布动态：填文字后发布跳转宠物大厅', async ({ page }) => {
  await page.goto('/')
  await setCurrentPet(page)
  await login(page, 'admin', '123456')

  await gotoPath(page, '/publish')
  await page.locator('[data-test="post-text"]').fill('今天天气超好')
  await page.locator('[data-test="post-publish"]').click()

  await expect(page).toHaveURL(/\/hall$/)
})

test('空内容点发布 → 提示请填写内容或添加照片', async ({ page }) => {
  await page.goto('/')
  await setCurrentPet(page)
  await login(page, 'admin', '123456')

  await gotoPath(page, '/publish')
  await page.locator('[data-test="post-publish"]').click()

  await expect(page.getByText('请填写内容或添加照片')).toBeVisible()
  await expect(page).toHaveURL(/\/publish$/)
})

test('详情页点赞 → 计数 +1，再点取消', async ({ page }) => {
  await page.goto('/')
  await setCurrentPet(page)
  await login(page, 'admin', '123456')

  await gotoPath(page, '/posts/5')
  const like = page.locator('[data-test="like"]')
  await expect(like).toContainText('32')

  await like.click()
  await expect(like).toContainText('33')

  await like.click()
  await expect(like).toContainText('32')
})

test('详情页评论追加、回复嵌套在父评论下', async ({ page }) => {
  await page.goto('/')
  await setCurrentPet(page)
  await login(page, 'admin', '123456')

  await gotoPath(page, '/posts/5')
  await expect(page.locator('[data-test="post-detail"]')).toBeVisible()

  await page.locator('[data-test="comment-input"]').fill('可爱！')
  await page.locator('[data-test="comment-send"]').click()
  await expect(page.locator('.comment__content').first()).toContainText('可爱！')

  await page.locator('[data-test^="reply-btn-"]').first().click()
  await page.locator('[data-test="reply-input"]').fill('谢谢～')
  await page.locator('[data-test="reply-send"]').click()
  await expect(page.locator('.comment--reply .comment__content')).toContainText('谢谢～')
})
