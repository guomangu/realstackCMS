export function extractWikiLinks(text) {
  if (typeof text !== 'string') return []
  return [...new Set([...text.matchAll(/\[\[([^\]]+)\]\]/g)].map((match) => match[1].trim()).filter(Boolean))]
}

export function normalizeFormStats(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return {}
  const source = payload.stats && typeof payload.stats === 'object' ? payload.stats : payload
  return Object.fromEntries(Object.entries(source).map(([key, value]) => {
    if (key === 'byModerationStatus' && value && typeof value === 'object') return [key, Object.fromEntries(Object.entries(value).map(([name, count]) => [name, safeCount(count)]))]
    if (key === 'numericFields' && value && typeof value === 'object') return [key, Object.fromEntries(Object.entries(value).map(([name, stats]) => [name, normalizeNumericStats(stats)]))]
    return [key, safeCount(value)]
  }))
}

const safeCount = (value) => Number.isFinite(Number(value)) ? Math.max(0, Math.min(1_000_000_000, Math.floor(Number(value)))) : 0
function normalizeNumericStats(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return { count: 0, sum: 0, avg: 0, min: 0, max: 0 }
  const finite = (number) => Number.isFinite(Number(number)) ? Math.max(-1_000_000_000, Math.min(1_000_000_000, Number(number))) : 0
  return { count: safeCount(value.count), sum: finite(value.sum), avg: finite(value.avg), min: finite(value.min), max: finite(value.max) }
}
