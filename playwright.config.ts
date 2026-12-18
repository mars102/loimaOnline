import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: 'tests',
  workers: 1,
  timeout: 60000,
  use: {
    baseURL: 'http://127.0.0.1:4173',
    launchOptions: {
      args: ['--enable-unsafe-swiftshader'],
      executablePath: process.env.CHROME_PATH,
    },
  },
  webServer: {
    command: 'npm run preview -w @loima/client -- --host 127.0.0.1 --strictPort',
    url: 'http://127.0.0.1:4173',
  },
})
