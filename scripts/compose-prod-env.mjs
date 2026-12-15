import { readFileSync } from 'node:fs'
import { parseEnv } from 'node:util'
import { validProductionDataDir } from './compose-prod-path.mjs'

const allowed = new Set([
  'POSTGRES_USER', 'POSTGRES_PASSWORD', 'POSTGRES_DB', 'CMS_PROD_DATA_DIR', 'CMS_ADMIN_HOST', 'AUTH_SECRET',
  'CORS_ORIGINS', 'ACME_EMAIL', 'EMAIL_PROVIDER', 'EMAIL_FROM', 'EMAIL_WEBHOOK_URL', 'EMAIL_WEBHOOK_SECRET',
  'CMS_STORAGE_DRIVER', 'CMS_BOOTSTRAP_ADMIN_TOKEN', 'CMS_INTERNAL_SECRET', 'CMS_PUBLIC_CNAME_TARGET',
  'CMS_PREVIEW_TOKEN', 'CMS_SHARE_TOKEN_SECRET', 'END_USER_JWT_SECRET',
  'OIDC_ISSUER', 'OIDC_CLIENT_ID', 'OIDC_CLIENT_SECRET', 'OIDC_REDIRECT_URI',
  'S3_ENDPOINT', 'S3_BUCKET', 'S3_REGION', 'S3_ACCESS_KEY_ID', 'S3_SECRET_ACCESS_KEY', 'S3_FORCE_PATH_STYLE',
  'CADDY_HTTP_PORT', 'CADDY_HTTPS_PORT', 'HARVESTER_PORT', 'HARVESTER_DB_POOL',
])
const required = ['POSTGRES_USER', 'POSTGRES_PASSWORD', 'POSTGRES_DB', 'CMS_PROD_DATA_DIR', 'CMS_ADMIN_HOST', 'AUTH_SECRET',
  'CORS_ORIGINS', 'ACME_EMAIL', 'EMAIL_PROVIDER', 'EMAIL_FROM', 'EMAIL_WEBHOOK_URL', 'EMAIL_WEBHOOK_SECRET']
const databaseParts = ['POSTGRES_USER', 'POSTGRES_PASSWORD', 'POSTGRES_DB']
const hostKeys = ['PATH', 'HOME', 'XDG_RUNTIME_DIR', 'XDG_CONFIG_HOME', 'XDG_DATA_HOME', 'XDG_CACHE_HOME']

export function readProductionFile(path) {
  let source
  try { source = readFileSync(path, 'utf8') } catch { return { errors: ['Unable to read the explicit environment file'] } }
  const errors = [], seen = new Set()
  for (const [index, line] of source.split(/\r?\n/).entries()) {
    const text = line.trimStart()
    if (!text || text.startsWith('#')) continue
    const match = /^([A-Z][A-Z0-9_]*)=(.*)$/.exec(text)
    if (!match || !allowed.has(match[1]) || seen.has(match[1])) { errors.push('Invalid, unknown or duplicate key at line ' + (index + 1)); continue }
    seen.add(match[1])
    if (!/^(?:[^\s#'"]*|"[^"\r\n]*"|'[^'\r\n]*')$/.test(match[2])) errors.push('Invalid literal at line ' + (index + 1))
  }
  if (errors.length) return { errors }
  let values
  try { values = parseEnv(source) } catch { return { errors: ['Unable to parse the environment file'] } }
  for (const key of seen) {
    const value = values[key]
    if (value === undefined || value !== value.trim() || /[\0\r\n]|\$(?:\{|[A-Za-z_])/.test(value)) errors.push(key + ' must be a single literal value without interpolation')
  }
  return { values, errors }
}

export function productionEnvironment(values, validate) {
  const errors = []
  const stopDefaults = { POSTGRES_USER: 'unused', POSTGRES_PASSWORD: 'unused', POSTGRES_DB: 'unused',
    CMS_PROD_DATA_DIR: '/tmp/realstackcms-prod-unused',
    CMS_ADMIN_HOST: 'unused.invalid', AUTH_SECRET: 'unused', CORS_ORIGINS: 'https://unused.invalid',
    ACME_EMAIL: 'unused@unused.invalid', EMAIL_PROVIDER: 'webhook', EMAIL_FROM: 'unused@unused.invalid',
    EMAIL_WEBHOOK_URL: 'https://unused.invalid' }
  const app = validate ? { ...values } : stopDefaults
  if (validate) {
    for (const key of required) if (!app[key]) errors.push(key + ' is required')
    if (app.CMS_PROD_DATA_DIR && !validProductionDataDir(app.CMS_PROD_DATA_DIR)) errors.push('CMS_PROD_DATA_DIR must be an absolute path outside the checkout without colon or parent segments')
    for (const key of databaseParts) if (app[key] && !/^[A-Za-z0-9._~-]+$/.test(app[key])) errors.push(key + ' must use URL-safe characters')
    for (const key of ['CADDY_HTTP_PORT', 'CADDY_HTTPS_PORT', 'HARVESTER_PORT', 'HARVESTER_DB_POOL']) {
      if (app[key] && (!/^\d+$/.test(app[key]) || Number(app[key]) < 1 || Number(app[key]) > 65535)) errors.push(key + ' must be a positive number')
    }
  }
  if (errors.length) return { errors }
  app.NODE_ENV = 'production'
  app.DATABASE_URL = 'postgres://' + app.POSTGRES_USER + ':' + app.POSTGRES_PASSWORD + '@database:5432/' + app.POSTGRES_DB
  app.REDIS_URL = 'redis://redis:6379'
  app.API_BASE_URL = app.EXPO_PUBLIC_API_URL = 'https://' + app.CMS_ADMIN_HOST
  return { app, errors }
}

export function engineEnvironment(app, host = process.env) {
  return { ...Object.fromEntries(hostKeys.filter((key) => host[key] !== undefined).map((key) => [key, host[key]])), ...app }
}
