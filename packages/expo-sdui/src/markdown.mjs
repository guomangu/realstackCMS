const quote = (value) => `"${String(value ?? '').replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/[\r\n]/g, ' ')}"`

export function buildMarkdownDocument({ title, slug, author, tags, body } = {}) {
  const lines = ['---', `title: ${quote(title)}`, `slug: ${quote(slug)}`, `author: ${quote(author)}`, 'tags:']
  for (const tag of Array.isArray(tags) ? tags : []) if (typeof tag === 'string' && tag.trim()) lines.push(`  - ${quote(tag.trim())}`)
  const content = typeof body === 'string' ? body.replace(/\r\n?/g, '\n').trim() : ''
  return `${lines.join('\n')}\n---\n\n# ${String(title ?? '').trim()}\n\n${content}\n`
}
