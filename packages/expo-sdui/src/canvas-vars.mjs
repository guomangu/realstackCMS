const blocked = new Set(['__proto__', 'prototype', 'constructor'])

function lookup(path, variables) {
  let value = variables
  for (const key of path.split('.')) {
    if (!key || blocked.has(key) || !value || typeof value !== 'object' || !Object.hasOwn(value, key)) return undefined
    value = value[key]
  }
  return value == null ? undefined : String(value)
}

function visit(value, variables) {
  if (typeof value === 'string') return value.replace(/\{\{var\.([^{}]+)\}\}/g, (token, path) => lookup(path.trim(), variables) ?? token)
  if (Array.isArray(value)) return value.map((item) => visit(item, variables))
  if (!value || typeof value !== 'object') return value
  return Object.fromEntries(Object.entries(value).filter(([key]) => !blocked.has(key)).map(([key, item]) => [key, visit(item, variables)]))
}

export function interpolateCanvasTreeVars(nodeOrTree, siteVariables) {
  const variables = siteVariables && typeof siteVariables === 'object' && !Array.isArray(siteVariables) ? siteVariables : {}
  return visit(nodeOrTree, variables)
}
