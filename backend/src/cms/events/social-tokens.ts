export function extractSocialTokens(input: unknown, pattern: RegExp, max = 20): string[] {
  const found = new Set<string>(), seen = new Set<object>(), limit = Math.max(0, Math.floor(max)); let budget = 100_000, strings = 0
  const visit = (value: unknown, depth: number): void => {
    if (depth > 8 || found.size >= limit || budget <= 0 || strings >= 256) return
    if (typeof value === 'string') {
      strings++; const text = value.slice(0, budget); budget -= text.length
      for (const match of text.matchAll(new RegExp(pattern.source, 'gi'))) { const token = match[1] ?? match[0]; if (token) found.add(token.toLowerCase()); if (found.size >= limit) break }
    } else if (value && typeof value === 'object' && !seen.has(value)) {
      seen.add(value); const values = Array.isArray(value) ? value : Object.values(value as Record<string, unknown>); for (const child of values) visit(child, depth + 1)
    }
  }
  visit(input, 0); return [...found].slice(0, limit)
}
