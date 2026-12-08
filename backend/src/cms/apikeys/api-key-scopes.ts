export const API_KEY_SCOPE_MATRIX = {
  'site:read': ['site:read'],
  'site:write': ['site:read', 'site:write'],
  'content:read': ['content:read'],
  'content:write': ['content:read', 'content:write'],
  'content:publish': ['content:read', 'content:write', 'content:publish'],
  'media:read': ['media:read'],
  'media:write': ['media:read', 'media:write'],
  'commerce:read': ['commerce:read'],
  'commerce:write': ['commerce:read', 'commerce:write'],
  'crm:read': ['crm:read'],
  'crm:write': ['crm:read', 'crm:write'],
  'audit:read': ['audit:read'],
  'audit:write': ['audit:read', 'audit:write'],
  'webhooks:read': ['webhooks:read'],
  'webhooks:write': ['webhooks:read', 'webhooks:write'],
  'forms:read': ['forms:read'],
  'forms:write': ['forms:read', 'forms:write'],
} as const
export type ApiKeyScope = keyof typeof API_KEY_SCOPE_MATRIX
export function normalizeApiKeyScopes(scopes: string[]): string[] {
  const allowed = new Set<string>(Object.keys(API_KEY_SCOPE_MATRIX))
  if (scopes.includes('*')) return ['*']
  const normalized = [...new Set(scopes.map((scope) => scope.trim()))]
  if (normalized.some((scope) => !allowed.has(scope))) throw new Error('Unsupported API key scope')
  return normalized.sort()
}
export function hasApiKeyScope(granted: string[], required: string): boolean {
  return granted.includes('*') || granted.some((scope) => API_KEY_SCOPE_MATRIX[scope as ApiKeyScope]?.includes(required as never))
}
