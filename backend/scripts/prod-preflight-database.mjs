export function inspectDatabaseUrl(raw, database) {
  if (!database) return { password: '', valid: false }
  try {
    const password = decodeURIComponent(database.password)
    const parts = [decodeURIComponent(database.username), password, decodeURIComponent(database.pathname.slice(1))]
    const safeParts = parts.every((part) => /^[A-Za-z0-9._~-]+$/.test(part))
    const valid = safeParts && !database.search && !database.hash && !/[%?#\s]/.test(raw) && raw.split('/').length === 4
    return { password, valid }
  } catch {
    return { password: '', valid: false }
  }
}
