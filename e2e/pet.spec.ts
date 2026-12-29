import { test, expect } from '@playwright/test'
import { login } from './helpers'

async function goToMe(page: import('@playwright/test').Page): Promise<void> {
  await page.locator('.layout__aside').getByText('我的', { exact: true }).click()
  await expect(page).toHaveURL(/\/me$/)
}

/** 与前端 src/utils/age.ts 同规则的年龄文本，用于断言由生日推导的展示。 */
function ageTextFromBirthday(birthday: string, now = new Date()): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(birthday)
  if (!match) return ''
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const nowYear = now.getFullYear()
  const nowMonth = now.getMonth() + 1
  const nowDay = now.getDate()
  let months = (nowYear - year) * 12 + (nowMonth - month)
  if (nowDay < day) months -= 1
  const years = Math.floor(months / 12)
  const rest = months % 12
  if (years > 0 && rest > 0) return `${years}岁${rest}个月`
  if (years > 0) return `${years}岁`
  if (rest > 0) return `${rest}个月`
  return '未满月'
}

async function pickOption(page: import('@playwright/test').Page, text: string): Promise<void> {
  await page
    .locator('.el-select-dropdown__item:visible')
    .filter({ hasText: new RegExp(`^${text}$`) })
    .click()
}

async function pickBreedOption(page: import('@playwright/test').Page, text: string): Promise<void> {
  await page.locator('.el-select-dropdown__item:visible').filter({ hasText: text }).first().click()
}

async function fillRequiredAndSave(
  page: import('@playwright/test').Page,
  species: string,
  nickname: string,
): Promise<void> {
  await page.locator('[data-test="pet-species"]').click()
  await pickOption(page, species)
  await page.getByPlaceholder('给宠物起个名字').fill(nickname)
  await page.getByRole('button', { name: '使用默认头像' }).click()
  await page.getByRole('button', { name: '保存', exact: true }).click()
}

test.beforeEach(async ({ page }) => {
  await login(page, 'admin', '123456')
})

test('我的页显示宠物卡片列表与添加宠物入口', async ({ page }) => {
  await goToMe(page)

  await expect(page.getByText('旺财')).toBeVisible()
  await expect(page.getByText('糯米')).toBeVisible()
  await expect(page.locator('[data-test="add-pet"]')).toBeVisible()
})

test('添加宠物：缺必填提示、填写保存后进入档案页', async ({ page }) => {
  await goToMe(page)
  await page.locator('[data-test="add-pet"]').click()
  await expect(page).toHaveURL(/\/pets\/new$/)

  // 空表单提交 → 提示「请补充种类/昵称/头像」
  await page.getByRole('button', { name: '保存', exact: true }).click()
  await expect(page.getByText('请补充种类/昵称/头像')).toBeVisible()

  // 填全保存 → 进入档案页
  await fillRequiredAndSave(page, '犬', '测试柯基')
  await expect(page).toHaveURL(/\/pets\/\d+$/)
  await expect(page.getByText('测试柯基')).toBeVisible()
})

test('建档：选种类后品种级联下拉可选，保存后档案展示品种', async ({ page }) => {
  await goToMe(page)
  await page.locator('[data-test="add-pet"]').click()
  await expect(page).toHaveURL(/\/pets\/new$/)

  // 种类选「犬」→ 品种下拉填充 DOG 品种
  await page.locator('[data-test="pet-species"]').click()
  await pickOption(page, '犬')
  await page.locator('[data-test="pet-breed"]').click()
  await pickBreedOption(page, '威尔士柯基犬')

  await page.getByPlaceholder('给宠物起个名字').fill('柯基豆')
  await page.getByRole('button', { name: '使用默认头像' }).click()
  await page.getByRole('button', { name: '保存', exact: true }).click()

  await expect(page).toHaveURL(/\/pets\/\d+$/)
  await expect(page.getByText('威尔士柯基犬')).toBeVisible()
})

test('建档选择生日，档案页展示由生日推导的年龄', async ({ page }) => {
  await goToMe(page)
  await page.locator('[data-test="add-pet"]').click()
  await expect(page).toHaveURL(/\/pets\/new$/)

  await page.locator('[data-test="pet-species"]').click()
  await pickOption(page, '犬')
  await page.getByPlaceholder('给宠物起个名字').fill('生日狗')
  await page.getByRole('button', { name: '使用默认头像' }).click()

  const birthday = page.getByPlaceholder('选择生日（选填）')
  await birthday.click()
  await birthday.fill('2023-06-15')
  await birthday.press('Enter')

  await page.getByRole('button', { name: '保存', exact: true }).click()
  await expect(page).toHaveURL(/\/pets\/\d+$/)

  await expect(page.locator('.profile__meta')).toContainText(ageTextFromBirthday('2023-06-15'))
})

test('档案页展示字段，编辑保存后生效', async ({ page }) => {
  await goToMe(page)
  await page.getByText('旺财').first().click()
  await expect(page).toHaveURL(/\/pets\/1$/)

  await expect(page.getByText('旺财')).toBeVisible()
  await expect(page.getByText(/柯基/).first()).toBeVisible()

  await page.getByRole('button', { name: '编辑', exact: true }).click()
  await expect(page).toHaveURL(/\/pets\/1\/edit$/)

  await page.getByPlaceholder('给宠物起个名字').fill('旺财改')
  await page.getByRole('button', { name: '保存', exact: true }).click()
  await expect(page).toHaveURL(/\/pets\/1$/)
  await expect(page.getByText('旺财改')).toBeVisible()
})

test('设为当前宠物后「我的」页当前宠物更新并高亮', async ({ page }) => {
  await goToMe(page)
  await page.getByText('糯米').first().click()
  await expect(page).toHaveURL(/\/pets\/2$/)

  await page.locator('[data-test="set-current"]').click()

  await goToMe(page)
  await expect(page.locator('[data-test="current-pet-name"]')).toContainText('糯米')
  await expect(page.locator('[data-test="pet-card"]').filter({ hasText: '糯米' })).toHaveClass(
    /pet-card--current/,
  )
})

test('删除非当前宠物：二次确认后从列表移除', async ({ page }) => {
  await goToMe(page)
  await page.locator('[data-test="add-pet"]').click()
  await fillRequiredAndSave(page, '猫', '待删除猫')
  await expect(page).toHaveURL(/\/pets\/\d+$/)

  await page.getByRole('button', { name: '删除', exact: true }).click()
  await page.getByRole('button', { name: '确定', exact: true }).click()

  await expect(page).toHaveURL(/\/me$/)
  await expect(page.getByText('待删除猫')).toHaveCount(0)
})

test('删除当前宠物：提示当前宠物不可删除', async ({ page }) => {
  await goToMe(page)
  await page.getByText('旺财').first().click()
  await expect(page).toHaveURL(/\/pets\/1$/)

  await page.locator('[data-test="set-current"]').click()

  await page.getByRole('button', { name: '删除', exact: true }).click()
  await page.getByRole('button', { name: '确定', exact: true }).click()

  await expect(page.getByText('当前宠物不能删除，请先切换')).toBeVisible()
  await expect(page).toHaveURL(/\/pets\/1$/)
})
