const count = (value) => Number.isFinite(Number(value)) ? Math.max(0, Math.min(Number.MAX_SAFE_INTEGER, Math.floor(Number(value)))) : 0
const text = (value, fallback = '') => typeof value === 'string' ? value.trim().slice(0, 500) : fallback

export function normalizeReadingStatsNode(node = {}, stats = null) {
  if (!node || typeof node !== 'object' || Array.isArray(node) || ![node.type, node.component, node.name].includes('ui.reading_stats')) return null
  const props = node.resolvedProps ?? node.props ?? node
  const source = stats && typeof stats === 'object' && !Array.isArray(stats) ? stats : {}
  return {
    type: 'ui.reading_stats',
    entityUid: text(props.entityUid),
    slug: text(props.slug),
    title: text(props.title, 'Temps de lecture') || 'Temps de lecture',
    wordCount: count(source.wordCount),
    readingMinutes: count(source.readingMinutes),
    views: count(source.views),
  }
}
