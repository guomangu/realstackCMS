import { defineConfig } from '@playwright/test'
import { E2E_TARGETS } from './helpers'

// Les trois cibles E2E doivent être fournies explicitement; voir .env.example.
// En cas d'échec, test-results/ contient error-context.md + capture + trace (uploadés en artifact CI).
export default defineConfig({
  testDir: './specs',
  timeout: 60_000,
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [
    ['list'],
    ['html', { open: 'never', outputFolder: 'playwright-report' }],
  ],
  use: {
    baseURL: E2E_TARGETS.baseUrl,
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
})
