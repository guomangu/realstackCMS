const text = (value, fallback = '') => typeof value === 'string' ? value.trim().slice(0, 300) : fallback
const count = (value) => Number.isFinite(Number(value)) ? Math.max(0, Math.min(Number.MAX_SAFE_INTEGER, Math.floor(Number(value)))) : 0

export function normalizePublicFormStatsNode(node = {}, stats = null) {
  if (!node || typeof node !== 'object' || Array.isArray(node) || ![node.type, node.component, node.name].includes('ui.form_stats')) return null
  const props = node.resolvedProps ?? node.props ?? node
  const source = stats && typeof stats === 'object' && !Array.isArray(stats) ? stats : {}
  const normalized = Object.fromEntries(Object.entries(source).filter(([, value]) => Number.isFinite(Number(value))).map(([key, value]) => [key, count(value)]))
  return { type: 'ui.form_stats', uid: text(props.uid), title: text(props.title, 'Statistiques formulaire') || 'Statistiques formulaire', stats: normalized }
}
