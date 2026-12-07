const MATRIX_TYPES = new Set([
  'heading_text',
  'image_gallery',
  'quote',
  'kpi_grid',
  'cta_banner',
  'rich_embed',
])

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

export function normalizeMatrixBlocks(value) {
  const blocks = Array.isArray(value) ? value : value?.blocks
  if (!Array.isArray(blocks)) return []
  return blocks
    .filter((block) => isRecord(block) && MATRIX_TYPES.has(block.type))
    .map((block) => ({
      type: block.type,
      props: isRecord(block.props) ? block.props : {},
      ...(typeof block.id === 'string' ? { id: block.id } : {}),
    }))
}
