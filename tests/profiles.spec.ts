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
