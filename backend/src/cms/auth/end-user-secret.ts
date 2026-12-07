import { randomBytes } from 'node:crypto'

const ephemeralEndUserSecret = randomBytes(32).toString('hex')

export function resolveEndUserSecret(env: NodeJS.ProcessEnv = process.env): string {
  const configured = [env.END_USER_JWT_SECRET, env.AUTH_SECRET].find((secret) => secret && secret.length >= 32)
  if (env.NODE_ENV === 'production' && !configured) {
    throw new Error('Production requires END_USER_JWT_SECRET or AUTH_SECRET of at least 32 characters')
  }
  return configured ?? ephemeralEndUserSecret
}
