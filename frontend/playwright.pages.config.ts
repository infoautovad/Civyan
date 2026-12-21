import { defineConfig, devices } from '@playwright/test'

const basePath = process.env.PAGES_BASE_PATH?.replace(/\/+$/, '') || ''
const baseURL = `http://127.0.0.1:5175${basePath}/`

export default defineConfig({
  testDir: './tests/pages',
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  use: { baseURL },
  webServer: {
    command: 'npm run preview:pages -- --port 5175',
    url: baseURL,
    reuseExistingServer: false,
  },
})
