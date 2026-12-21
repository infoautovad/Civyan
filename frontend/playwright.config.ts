import { randomBytes } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { defineConfig, devices } from '@playwright/test'

const password = (process.env.CIVYAN_E2E_PASSWORD ??= randomBytes(24).toString('base64url'))
const python = process.platform === 'win32' ? '.\\.venv\\Scripts\\python.exe' : './.venv/bin/python'

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  workers: 3,
  timeout: 45000,
  expect: { timeout: 10000 },
  use: { baseURL: 'http://127.0.0.1:5174', trace: 'retain-on-failure' },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
  ],
  webServer: [
    {
      command: `${python} tests/preview_server.py`,
      cwd: fileURLToPath(new URL('../backend/', import.meta.url)),
      url: 'http://127.0.0.1:8011/ready',
      env: { CIVYAN_E2E_PASSWORD: password },
      timeout: 45000,
    },
    {
      command: 'npm run preview -- --port 5174',
      url: 'http://127.0.0.1:5174',
      env: { CIVYAN_E2E: '1' },
      timeout: 45000,
    },
  ],
})
