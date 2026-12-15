import { createApp } from '../src/app.js'
import { createTestHasher } from '../src/cms/auth/password-hasher.js'
import type { EmailService } from '../src/cms/email/email-service.js'
import { createMemoryRateLimiter } from '../src/lib/rate-limit.js'
import { createMemoryAuthStore } from './helpers/memory-auth-store.js'
import { createMemoryStores } from './helpers/memory-stores.js'

export const bootstrap = 'q8V4nZ2xM7cP9rT5kW1hY6dL3sB0fG7a'
export const password = 'P71-synthetic-password'
export const register = (email: string, extra: Record<string, string> = {}) => ({ email, displayName: 'QA', password, ...extra })
export const post = (app: ReturnType<typeof createApp>, path: string, body: unknown) =>
  app.request(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
export const code = async (response: Response) => (await response.json() as { error: { code: string } }).error.code

export function fixture(max = 100, bootstrapToken = bootstrap) {
  const users = createMemoryAuthStore(), sites = createMemoryStores().sites, sent: { to: string; text: string }[] = []
  const email: EmailService = { config: () => ({ provider: 'webhook', configured: true, from: 'qa@acme.io' }),
    send: async (to, _subject, text) => { sent.push({ to, text }) } }
  const app = createApp({ auth: { users, sites, hasher: createTestHasher(), bootstrapToken, email,
    rateLimiter: createMemoryRateLimiter({ windowMs: 60_000, max }) } })
  return { app, users, sent }
}

export async function production(fn: () => Promise<void>) {
  const old = { NODE_ENV: process.env.NODE_ENV, API_BASE_URL: process.env.API_BASE_URL }
  process.env.NODE_ENV = 'production'; process.env.API_BASE_URL = 'https://admin.acme.io'
  try { await fn() } finally {
    for (const [key, value] of Object.entries(old)) value === undefined ? delete process.env[key] : process.env[key] = value
  }
}
