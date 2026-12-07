export function extractHashtags(input: unknown): string[] {
  const found = new Set<string>(), seen = new Set<object>(); let budget = 100_000, strings = 0
  const visit = (value: unknown, depth: number): void => {
    if (depth > 8 || found.size >= 20 || budget <= 0 || strings >= 256) return
    if (typeof value === 'string') {
      strings++; const text = value.slice(0, budget); budget -= text.length
      for (const match of text.matchAll(/(?:^|[\s(])#([a-zA-Z0-9_-]{2,32})/g)) { found.add(match[1].toLowerCase()); if (found.size >= 20) break }
    } else if (value && typeof value === 'object' && !seen.has(value)) {
      seen.add(value); const values = Array.isArray(value) ? value : Object.values(value as Record<string, unknown>); for (const child of values) visit(child, depth + 1)
    }
  }
  visit(input, 0); return [...found].slice(0, 20)
}
export function mergeHashtags(data: Record<string, unknown>): string[] {
  const explicit = Array.isArray(data.hashtags) ? data.hashtags.filter((tag): tag is string => typeof tag === 'string').map((tag) => tag.trim().replace(/^#/, '').toLowerCase()).filter(Boolean) : []
  return [...new Set([...explicit, ...extractHashtags(data)])].slice(0, 20)
}
export function attachExtractedHashtags(data: Record<string, unknown>): Record<string, unknown> {
  if (Array.isArray(data.hashtags)) return data
  const hashtags = extractHashtags(data)
  return hashtags.length ? { ...data, hashtags } : data
}
