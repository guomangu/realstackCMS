export type EmailBlock =
  | { type: 'hero'; title: string; text?: string }
  | { type: 'text'; text: string }
  | { type: 'cta'; label: string; href: string }
  | { type: 'divider' }
const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!)
const safeHref = (href: string) => { try { const url = new URL(href); return ['http:', 'https:'].includes(url.protocol) ? url.href : null } catch { return null } }
export function compileEmailBlocks(blocks: EmailBlock[]): string {
  if (!Array.isArray(blocks) || blocks.length > 200) throw new Error('Invalid email block list')
  return blocks.map((block) => {
    if (block.type === 'hero') return `<h1 style="font: bold 28px Arial,sans-serif; margin: 0 0 12px">${escapeHtml(block.title)}</h1>${block.text ? `<p style="font: 16px Arial,sans-serif; line-height: 1.5">${escapeHtml(block.text)}</p>` : ''}`
    if (block.type === 'text') return `<p style="font: 16px Arial,sans-serif; line-height: 1.5; margin: 0 0 16px">${escapeHtml(block.text)}</p>`
    if (block.type === 'cta') { const href = safeHref(block.href); if (!href) throw new Error('CTA URL must use HTTP or HTTPS'); return `<a href="${escapeHtml(href)}" style="display: inline-block; padding: 12px 20px; background: #111827; color: #fff; text-decoration: none">${escapeHtml(block.label)}</a>` }
    if (block.type === 'divider') return '<hr style="border: 0; border-top: 1px solid #d1d5db; margin: 24px 0">'
    throw new Error('Unsupported email block')
  }).join('')
}
