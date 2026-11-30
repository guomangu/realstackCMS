import { defineConfig } from '@playwright/test'

// E2E CI-only : backend sur E2E_API_URL (défaut :3000), SPA statique sur E2E_BASE_URL (défaut :8081).
export default defineConfig({
  testDir: './specs',
  timeout: 60_000,
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [['list']],
  use: { baseURL: process.env.E2E_BASE_URL ?? 'http://127.0.0.1:8081' },
})
