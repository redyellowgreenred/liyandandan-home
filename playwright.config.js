import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: './tests',
  timeout: 60000,
  workers: 2,
  use: {
    baseURL: process.env.BASE_URL || 'http://127.0.0.1:4173/',
    channel: process.env.PW_CHANNEL || undefined,
    launchOptions: { args: ['--enable-unsafe-swiftshader'] },
    viewport: { width: 1280, height: 760 },
  },
  webServer: process.env.BASE_URL
    ? undefined
    : {
        command: 'npm run preview -- --host 127.0.0.1',
        url: 'http://127.0.0.1:4173/',
        reuseExistingServer: true,
      },
})
