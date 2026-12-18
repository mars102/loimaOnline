import { test, expect } from '@playwright/test'
test('mobile tap during loading starts the walk', async ({ browser }) => {
  const page = await browser.newPage({
    viewport: { width: 360, height: 640 },
    hasTouch: true,
    isMobile: true,
  })
  let release!: () => void
  const gate = new Promise<void>((resolve) => {
    release = resolve
  })
  await page.route(/\/Game-[^/]+\.js$/, async (route) => {
    await gate
    await route.continue()
  })
  await page.goto('http://127.0.0.1:4173', { waitUntil: 'domcontentloaded' })
  await page.locator('#start').tap()
  await expect(page.locator('#start')).toContainText('Запустим')
  release()
  await expect(page.locator('#intro')).toBeHidden({ timeout: 30000 })
  await expect(page.locator('#stick')).toBeVisible()
  await page.close()
})
test('walk to the bus stop, mount, dismount and return', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('/')
  await expect(page.locator('#start')).toContainText('Начать прогулку', { timeout: 30000 })
  await page.locator('#start').click()
  await page.evaluate(() => document.exitPointerLock())
  await page.waitForFunction(() => !document.pointerLockElement)
  await page.locator('#stopView').click()
  await expect(page.locator('#location')).toHaveText('Остановка')
  await page.keyboard.down('Shift')
  await page.keyboard.down('w')
  await expect(page.locator('#mount')).toBeVisible({ timeout: 30000 })
  await page.keyboard.up('w')
  await page.keyboard.up('Shift')
  await page.keyboard.press('e')
  await expect(page.locator('#mount')).toContainText('Слезть')
  await page.keyboard.press('e')
  await expect(page.locator('#mount')).toContainText('Сесть')
  await page.keyboard.press('q')
  await expect(page.locator('#winter')).toBeHidden()
  expect(errors).toEqual([])
})
