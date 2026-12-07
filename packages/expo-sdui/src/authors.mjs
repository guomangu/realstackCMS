const count = (value) => Number.isFinite(Number(value)) ? Math.max(0, Math.min(1_000_000_000, Math.floor(Number(value)))) : 0
const url = (value) => typeof value === 'string' && /^(https?:\/\/|\/)/i.test(value.trim()) ? value.trim() : null

export function normalizeAuthorProfile(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return null
  const source = payload.author && typeof payload.author === 'object' ? payload.author : payload
  const result = { ...source }
  for (const key of Object.keys(result)) if (/count|total|followers|articles|posts/i.test(key)) result[key] = count(result[key])
  for (const key of Object.keys(result)) if (/url|image|avatar|photo/i.test(key)) result[key] = url(result[key])
  return result
}
