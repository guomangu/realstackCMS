export function projectDocumentData(data: Record<string, unknown>, fields?: string[]): Record<string, unknown> {
  if (!fields || fields.length === 0) return data
  const selected: Record<string, unknown> = {}
  for (const field of fields) if (Object.hasOwn(data, field)) selected[field] = data[field]
  return selected
}
