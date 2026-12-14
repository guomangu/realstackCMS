#!/usr/bin/env node
import { isIP } from 'node:net'

const env = process.env
const issues = []
const read = (name) => (env[name] ?? '').trim()
const badSecretValues = new Set(['password', 'postgres_password', 'changeme', 'change_me', 'change-me', 'super_secret_changeme_for_production', 'secret', 'development', 'dev-secret', 'test-secret', 'example'])
const weakSecretPattern = /(change.?me|replace.?me|your.?secret|dev.?secret|test.?secret|sample|example|password)/i

function add(name, reason) { issues.push(name + ': ' + reason) }
function isWeakSecret(value, minimum = 32) {
  const normalized = value.toLowerCase()
  return value.length < minimum || new Set(value).size < 8 || badSecretValues.has(normalized) || weakSecretPattern.test(value) || /^(.+)\1+$/.test(value)
}
function isLocalHost(hostname) {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '')
  return host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local') ||
    host.endsWith('.internal') || host.endsWith('.test') || host.endsWith('.example') || host.endsWith('.invalid') ||
    ['example.com', 'example.org', 'example.net'].some((domain) => host === domain || host.endsWith('.' + domain)) ||
    host === '0.0.0.0' || host === '::' || host === '::1' || (isIP(host) === 4 && host.startsWith('127.'))
}
function parseUrl(name, value, protocols, { requireCredentials = false, credentialFree = false, publicHttps = false } = {}) {
  if (!value) { add(name, 'is required'); return null }
  let url
  try { url = new URL(value) } catch { add(name, 'must be a valid URL'); return null }
  if (!url.hostname) add(name, 'must include a host')
  if (!protocols.includes(url.protocol)) add(name, 'uses an unsupported protocol')
  if (isLocalHost(url.hostname)) add(name, 'must not point to localhost or a development host')
  if (publicHttps && url.protocol !== 'https:') add(name, 'must use HTTPS')
  if (credentialFree && (url.username || url.password)) add(name, 'must not contain URL credentials')
  if (requireCredentials && (!url.username || !url.password)) add(name, 'must contain database credentials')
  return url
}
function validProductionEmail(value) { return /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(value) && !isLocalHost(value.split('@').at(-1) ?? '') }

if (read('NODE_ENV') !== 'production') add('NODE_ENV', 'must be production')
const database = parseUrl('DATABASE_URL', read('DATABASE_URL'), ['postgres:', 'postgresql:'], { requireCredentials: true })
let databasePassword = ''
try { databasePassword = database ? decodeURIComponent(database.password) : '' } catch { add('DATABASE_URL', 'contains malformed credentials') }
if (database && isWeakSecret(databasePassword, 16)) add('DATABASE_URL', 'database password is too short or matches a development placeholder')
if (database && databasePassword && !/^[A-Za-z0-9._~-]+$/.test(databasePassword)) add('DATABASE_URL', 'database password must use URL-safe characters only')
if (database && (!database.pathname || database.pathname === '/')) add('DATABASE_URL', 'must include a database name')
parseUrl('REDIS_URL', read('REDIS_URL'), ['redis:', 'rediss:'])
if (isWeakSecret(read('AUTH_SECRET'))) add('AUTH_SECRET', 'must be a strong secret of at least 32 characters')

const origins = read('CORS_ORIGINS').split(',').map((origin) => origin.trim()).filter(Boolean)
if (!origins.length) add('CORS_ORIGINS', 'must contain at least one production origin')
for (const origin of origins) {
  const url = parseUrl('CORS_ORIGINS', origin, ['https:'], { publicHttps: true, credentialFree: true })
  if (url && (url.pathname !== '/' || url.search || url.hash)) add('CORS_ORIGINS', 'entries must be origins without paths or query strings')
}

if (read('EMAIL_PROVIDER') !== 'webhook') add('EMAIL_PROVIDER', 'must be webhook; console and SMTP are not production providers')
parseUrl('EMAIL_WEBHOOK_URL', read('EMAIL_WEBHOOK_URL'), ['https:'], { publicHttps: true, credentialFree: true })
const from = read('EMAIL_FROM')
if (!validProductionEmail(from)) add('EMAIL_FROM', 'must be a production email address, not a localhost or development address')
if (!validProductionEmail(read('ACME_EMAIL'))) add('ACME_EMAIL', 'must be a production email address, not a placeholder or development address')

const bootstrapToken = read('CMS_BOOTSTRAP_ADMIN_TOKEN')
if (bootstrapToken && isWeakSecret(bootstrapToken)) add('CMS_BOOTSTRAP_ADMIN_TOKEN', 'must be a strong secret when configured')
for (const name of ['CMS_INTERNAL_SECRET', 'CMS_PREVIEW_TOKEN', 'CMS_SHARE_TOKEN_SECRET', 'COMMERCE_WEBHOOK_SECRET', 'END_USER_JWT_SECRET']) {
  const value = read(name)
  if (value && isWeakSecret(value)) add(name, 'must be a strong secret when configured')
}

const storageDriver = read('CMS_STORAGE_DRIVER') || 'local'
if (!['local', 's3'].includes(storageDriver)) add('CMS_STORAGE_DRIVER', 'must be local or s3')
if (storageDriver === 's3') {
  parseUrl('S3_ENDPOINT', read('S3_ENDPOINT'), ['https:'], { publicHttps: true, credentialFree: true })
  if (!read('S3_BUCKET')) add('S3_BUCKET', 'is required when CMS_STORAGE_DRIVER=s3')
  if (isWeakSecret(read('S3_ACCESS_KEY_ID'), 16)) add('S3_ACCESS_KEY_ID', 'must be non-development when CMS_STORAGE_DRIVER=s3')
  if (isWeakSecret(read('S3_SECRET_ACCESS_KEY'), 16)) add('S3_SECRET_ACCESS_KEY', 'must be a strong secret when CMS_STORAGE_DRIVER=s3')
}

const oidcNames = ['OIDC_ISSUER', 'OIDC_CLIENT_ID', 'OIDC_CLIENT_SECRET', 'OIDC_REDIRECT_URI']
const oidcIssuer = read('OIDC_ISSUER')
if (oidcNames.some((name) => read(name))) {
  if (!oidcIssuer) add('OIDC_ISSUER', 'is required when any OIDC variable is configured')
  if (oidcIssuer) parseUrl('OIDC_ISSUER', oidcIssuer, ['https:'], { publicHttps: true })
  if (!read('OIDC_CLIENT_ID')) add('OIDC_CLIENT_ID', 'is required when OIDC_ISSUER is configured')
  if (!read('OIDC_CLIENT_SECRET')) add('OIDC_CLIENT_SECRET', 'is required when OIDC_ISSUER is configured')
  else if (isWeakSecret(read('OIDC_CLIENT_SECRET'), 16)) add('OIDC_CLIENT_SECRET', 'must not be a placeholder when OIDC is configured')
  if (!read('OIDC_REDIRECT_URI')) add('OIDC_REDIRECT_URI', 'is required when OIDC_ISSUER is configured')
  else parseUrl('OIDC_REDIRECT_URI', read('OIDC_REDIRECT_URI'), ['https:'], { publicHttps: true })
}

parseUrl('API_BASE_URL', read('API_BASE_URL'), ['https:'], { publicHttps: true })
parseUrl('EXPO_PUBLIC_API_URL', read('EXPO_PUBLIC_API_URL'), ['https:'], { publicHttps: true })

if (issues.length) {
  console.error('Préflight production refusé :')
  for (const issue of issues) console.error('- ' + issue)
  process.exitCode = 1
} else {
  console.log('Préflight production réussi.')
}
