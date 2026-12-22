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
  await page.locator('#intro .server').click()
  await page.locator('#start').tap()
  await expect(page.locator('#start')).toContainText('Запустим')
  release()
  await expect(page.locator('#intro')).toBeHidden({ timeout: 30000 })
  await expect(page.locator('#stick')).toBeVisible()
  await expect(
    page.locator('label').filter({ hasText: 'Время суток' }).locator('select'),
  ).toHaveValue('night')
  await expect(page.locator('label').filter({ hasText: 'Погода' }).locator('select')).toHaveValue(
    'clear',
  )
  const torch = page.locator('#torch')
  await expect(torch).toHaveAttribute('aria-pressed', 'false')
  await torch.tap()
  await expect(torch).toHaveAttribute('aria-pressed', 'true')
  await page.keyboard.press('l')
  await expect(torch).toHaveAttribute('aria-pressed', 'false')
  await page.close()
})
test('walk to the bus stop, mount, dismount and return', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('/')
  await expect(page.locator('#start')).toContainText('Старт', { timeout: 30000 })
  await page.locator('#intro .server').click()
  await page.locator('#start').click()
  await page.evaluate(() => document.exitPointerLock())
  await page.waitForFunction(() => !document.pointerLockElement)
  await page.keyboard.press('F3')
  await expect(page.locator('#perf')).toContainText('FPS')
  await page.keyboard.press('F3')
  await expect(page.locator('#perf')).toBeHidden()
  await page.locator('#stopView').click()
  await expect(page.locator('#location')).toHaveText('Остановка')
  await page.keyboard.down('Shift')
  await page.keyboard.down('w')
  await expect(page.locator('#mount')).toBeVisible({ timeout: 30000 })
  await page.keyboard.up('w')
  await page.keyboard.up('Shift')
  const view = page.locator('#viewMode')
  await page.keyboard.press('v')
  await expect(view).toBeHidden()
  await page.keyboard.press('e')
  await expect(page.locator('#mount')).toContainText('Слезть')
  await expect(view).toHaveAttribute('aria-pressed', 'false')
  await page.keyboard.press('v')
  await expect(view).toHaveAttribute('aria-pressed', 'true')
  await page.keyboard.press('e')
  await expect(page.locator('#mount')).toContainText('Сесть')
  await expect(view).toBeHidden()
  await page.keyboard.press('q')
  await expect(page.locator('#winter')).toBeVisible()
  await page.locator('#leaveForest').click()
  await expect(page.locator('#winter')).toBeHidden()
  await expect(view).toBeHidden()
  expect(errors).toEqual([])
})

test('rotating a phone releases movement and keeps forest controls tappable', async ({
  browser,
}) => {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
  })
  try {
    await page.goto('http://127.0.0.1:4173')
    await page.locator('#intro .server').click()
    await page.tap('#start')
    await expect(page.locator('#stick')).toBeVisible({ timeout: 30000 })
    await page.tap('#places')
    await page.tap('#stopView')
    await page.keyboard.down('w')
    await expect(page.locator('#mount')).toBeVisible({ timeout: 30000 })
    await page.keyboard.up('w')
    const input = await page.context().newCDPSession(page)
    const stick = await page.locator('#stick').boundingBox()
    await input.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x: stick!.x + stick!.width / 2, y: stick!.y + 10 }],
    })
    await expect(page.locator('#stick i')).not.toHaveCSS('transform', 'none')
    await page.setViewportSize({ width: 844, height: 390 })
    await expect(page.locator('#stick i')).toHaveCSS('transform', 'none')
    await input.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await expect
      .poll(() =>
        page
          .locator('#world canvas')
          .evaluate((canvas: HTMLCanvasElement) => canvas.width / canvas.height),
      )
      .toBeCloseTo(844 / 390, 2)
    await expect(page.locator('#viewMode')).toBeHidden()
    await page.tap('#bag')
    await page.getByText('Взять термос с мотособаки').tap()
    await page.tap('#bag')
    await expect(page.getByText('Выпить чай · 3')).toBeVisible()
    await page.getByText('Бинокль ×3,5').tap()
    await expect(page.locator('.optics')).toBeVisible()
    await page.tap('#mount')
    await expect(page.locator('.optics')).toBeHidden()
    await expect(page.locator('#mount')).toContainText('Слезть')
    await page.tap('#viewMode')
    await expect(page.locator('#viewMode')).toHaveAttribute('aria-pressed', 'true')
    await page.setViewportSize({ width: 390, height: 844 })
    await page.tap('#mount')
    await expect(page.locator('#mount')).toContainText('Сесть')
    await expect(page.locator('#viewMode')).toBeHidden()
  } finally {
    await page.close()
  }
})

test('keeps WebGL textures when the browser rejects antialiasing', async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = new Proxy(HTMLCanvasElement.prototype.getContext, {
      apply(fn, canvas, args) {
        if (args[0] === 'webgl2' && args[1]?.antialias) return null
        return Reflect.apply(fn, canvas, args)
      },
    })
  })
  await page.goto('/')
  await expect(page.locator('#start')).toContainText('Старт', { timeout: 30000 })
  await expect(page.locator('#err')).toBeEmpty()
  expect(
    await page
      .locator('#world canvas')
      .evaluate(
        (el) => (el as HTMLCanvasElement).getContext('webgl2')?.getContextAttributes()?.antialias,
      ),
  ).toBe(false)
})

test('third person loads the face only when needed and switches back', async ({ page }) => {
  const assets = new Set<string>()
  page.on('response', (response) => {
    if (response.ok() && /\/(LeePerrySmith|Map-COL)-/.test(response.url()))
      assets.add(response.url())
  })
  await page.goto('/')
  await page.locator('#intro .server').click()
  await page.locator('#start').click()
  await expect(page.locator('#intro')).toBeHidden({ timeout: 30000 })
  await page.keyboard.press('v')
  await expect(page.locator('#viewMode')).toBeHidden()
  await page.evaluate(() => document.exitPointerLock())
  await page.locator('#stopView').click()
  await page.keyboard.down('w')
  await expect(page.locator('#mount')).toBeVisible({ timeout: 30000 })
  await page.keyboard.up('w')
  await page.keyboard.press('e')
  await expect(page.locator('#viewMode')).toBeVisible()
  expect(assets.size).toBe(0)
  await page.keyboard.press('v')
  await expect(page.locator('#viewMode')).toHaveAttribute('aria-pressed', 'true')
  await expect.poll(() => assets.size).toBe(2)
  await page.keyboard.press('v')
  await expect(page.locator('#viewMode')).toHaveAttribute('aria-pressed', 'false')
})
