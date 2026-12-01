import { defineConfig, devices } from '@playwright/test'

// E2E smoke: builds the app, serves it with `vite preview`, and mocks
// /api/analyze in the browser so no Groq key or network is needed.
// Set PW_CHROMIUM_PATH to use a locally installed Chrome instead of
// `npx playwright install chromium`.
const launchOptions = process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {}
const port = Number(process.env.PW_PORT || 4273)
const baseURL = 'http://127.0.0.1:' + port

export default defineConfig({
  testDir: 'e2e',
  globalSetup: './e2e/setup.js',
  timeout: 30_000,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL,
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'chromium', testIgnore: '**/mobile-tickets.spec.js', use: { launchOptions, ...devices['Desktop Chrome'] } },
    // Same specs on a phone-sized Chromium viewport (touch, 412px wide).
    { name: 'mobile', use: { launchOptions, ...devices['Pixel 7'] } },
    { name: 'mobile-webkit', testMatch: '**/mobile-tickets.spec.js', use: { ...devices['iPhone 13'] } },
  ],
})
