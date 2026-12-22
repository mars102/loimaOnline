import { test, expect } from '@playwright/test'
test('guest progress follows the login code and stale saves cannot overwrite it', async ({
  page,
  browser,
}) => {
  await page.goto('/')
  const trip = { item: 'bottle', cans: 1, eaten: 0, earnings: 200 }
  await page.evaluate((t) => localStorage.setItem('loima.trip.v2', JSON.stringify(t)), trip)
  await page.getByText('Создать профиль', { exact: true }).click()
  await page.getByPlaceholder(/Ник/).fill('Лесник')
  await page.getByText('Создать профиль', { exact: true }).click()
  const code = await page.getByLabel('Секретный код').inputValue()
  expect(code.length).toBe(32)
  await page.getByText('Код сохранён', { exact: false }).click()
  await expect(page.locator('.accounts')).toContainText('Лесник')
  const other = await browser.newPage()
  try {
    await other.goto('/')
    await other.getByText('Войти', { exact: true }).click()
    await other.getByPlaceholder('Секретный код').fill(code)
    await other.getByText('Войти', { exact: true }).click()
    await expect(other.locator('.accounts')).toContainText('Лесник')
    const options = { headers: { 'X-Loima': '1' }, data: {} }
    const profile = await (await other.request.post('/api/me', options)).json()
    expect(profile.data.trip).toEqual(trip)
    profile.data.trip.item = 'call'
    const save = { ...options, data: profile }
    expect((await other.request.post('/api/save', save)).status()).toBe(200)
    expect((await page.request.post('/api/save', save)).status()).toBe(409)
    expect((await (await page.request.post('/api/me', options)).json()).data.trip.item).toBe('call')
    await page.getByText('Выйти', { exact: true }).click()
    await page.getByText('Выйти', { exact: true }).click()
    await expect(page.locator('.accounts')).toContainText('Гость')
    expect((await page.request.post('/api/me', options)).status()).toBe(401)
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('loima.trip.v2')!))).toEqual(
      trip,
    )
  } finally {
    await other.close()
  }
})

test('village backpack changes clothing, nickname and visibility on mobile', async ({
  browser,
}) => {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  })
  try {
    await page.goto('/')
    await page.evaluate(() =>
      localStorage.setItem(
        'loima.trip.v2',
        JSON.stringify({ item: 'bottle', cans: 1, eaten: 0, owned: ['Варежки'], meat: 2 }),
      ),
    )
    await page.getByText('Создать профиль', { exact: true }).tap()
    await page.getByPlaceholder(/Ник/).fill('Лесник')
    await page.getByText('Создать профиль', { exact: true }).tap()
    await page.getByText('Код сохранён', { exact: false }).tap()
    await expect(page.locator('.accounts')).toContainText('Лесник')
    await page.locator('#intro .server').click()
    await page.locator('#start').tap()
    await expect(page.locator('#intro')).toBeHidden({ timeout: 30000 })
    await page.tap('#villageBag')
    const bag = page.getByRole('dialog', { name: 'Инвентарь' })
    await expect(bag).toContainText('Лесник')
    await bag.getByRole('button', { name: 'Открыть телефон' }).tap()
    await expect(page.locator('dialog.phone')).toBeVisible()
    await page.getByLabel('Закрыть телефон').tap()
    await expect(bag).toBeVisible()
    await bag.getByText('Варежки', { exact: false }).first().tap()
    await expect(bag).toContainText('Снять')
    await bag.getByText('Имя', { exact: true }).tap()
    await bag.getByPlaceholder('Например, Север').fill('Лесная сова')
    await bag.getByText('Сохранить', { exact: true }).tap()
    await expect(bag).toContainText('Лесная сова')
    await bag.getByText('Скрыться').tap()
    await bag.getByText('Показаться в селе').tap()
    await expect(bag).toContainText('В селе рядом')
    await bag.getByText('Скрыться').tap()
    await bag.getByRole('button', { name: 'Закрыть' }).tap()
    await expect(bag).toBeHidden()
    await page.reload()
    await expect(page.locator('.accounts')).toContainText('Лесная сова')
  } finally {
    await page.close()
  }
})

test('private room and draggable player in the phone lobby', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await page.getByText('Создать профиль', { exact: true }).click()
  await page.getByPlaceholder(/Ник/).fill('Лыжник')
  await page.getByText('Создать профиль', { exact: true }).click()
  await page.getByText('Код сохранён', { exact: false }).click()
  const portrait = page.locator('.portrait canvas').first()
  await expect(page.locator('#intro .portrait')).toContainText('Лыжник')
  const before = await portrait.screenshot()
  await portrait.hover()
  await page.mouse.down()
  await page.mouse.move(315, 120)
  await page.mouse.up()
  expect((await portrait.screenshot()).equals(before)).toBe(false)
  await expect(page.locator('#start')).toBeDisabled()
  const search = page.getByPlaceholder('Поиск сервера')
  await search.fill('юг')
  await expect(page.getByText('Серверы не найдены')).toBeVisible()
  await search.fill('ЛОЙ')
  await page.locator('#intro .server').click()
  await expect(page.locator('#intro')).toBeVisible()
  await page.locator('#start').click()
  await expect(page.locator('#intro')).toBeHidden()
  await page.evaluate(() => document.exitPointerLock())
  await page.waitForFunction(() => !document.pointerLockElement)
  await page.locator('#villageBag').click()
  await page.locator('.pack .openRoom').click()
  const lobby = page.getByRole('dialog', { name: 'Серверы' })
  await lobby.getByPlaceholder('Название сервера').fill('Север')
  await lobby.getByRole('checkbox').check()
  await lobby.getByText('Создать и подключиться').click()
  await expect(page.locator('.pack .openRoom')).toContainText('Север')
  await expect(page.locator('.pack input[readonly]')).toHaveValue(/.{32}/)
})
