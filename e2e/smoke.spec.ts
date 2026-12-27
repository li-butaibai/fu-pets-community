import { test, expect } from '@playwright/test'

test('renders the login page by default', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('#app')).not.toBeEmpty()
  await expect(page.getByText('欢迎回来')).toBeVisible()
})
