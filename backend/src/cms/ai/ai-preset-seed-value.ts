/** Valeurs de démonstration conformes aux types de champs du CMS. */
export function presetSeedValue(name: string, fieldType: string, index: number, taxonomyTerms: string[]): unknown {
  const label = name.charAt(0).toUpperCase() + name.slice(1)
  const text = `${label} ${index + 1}`
  switch (fieldType) {
    case 'number': return (index + 1) * 10
    case 'boolean': return true
    case 'taxonomy': return taxonomyTerms[index % Math.max(1, taxonomyTerms.length)] ?? ''
    case 'url': return `https://example.com/${index + 1}`
    case 'richtext': return {
      type: 'doc', version: 1,
      nodes: [{ type: 'paragraph', children: [{ type: 'text', text }] }],
    }
    default: return text
  }
}
