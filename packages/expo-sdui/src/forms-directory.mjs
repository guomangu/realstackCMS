const text = (value) => typeof value === 'string' ? value.trim().slice(0, 300) : ''

export function normalizeFormsDirectoryNode(node = {}, items = []) {
  if (!node || typeof node !== 'object' || Array.isArray(node) || ![node.type, node.component, node.name].includes('ui.forms_directory')) return null
  const props = node.resolvedProps ?? node.props ?? node
  const limit = Number(props.limit)
  const rows = Array.isArray(items) ? items : []
  const forms = rows.filter((item) => item && typeof item === 'object' && !Array.isArray(item)).map((item) => ({
    uid: text(item.uid), name: text(item.name), title: text(item.title ?? item.name), description: text(item.description),
  })).filter((item) => item.uid)
  const bounded = Number.isFinite(limit) ? Math.max(0, Math.min(100, Math.floor(limit))) : forms.length
  return { type: 'ui.forms_directory', title: text(props.title) || 'Formulaires', limit: bounded, items: forms.slice(0, bounded) }
}
