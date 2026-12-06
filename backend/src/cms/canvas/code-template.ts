export function renderCodeTemplate(template: string, props: Record<string, unknown>): string {
  const escaped = (value: unknown) => String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)
  return template.replace(/{{\s*([a-zA-Z0-9_.-]+)\s*}}/g, (_match, key: string) => escaped(key.split('.').reduce((v: unknown, part) => v && typeof v === 'object' ? (v as Record<string, unknown>)[part] : undefined, props)))
}
export function sanitizeScopedCss(css: string): string {
  return css.replace(/@import[^;]*;?/gi, '').replace(/expression\s*\([^)]*\)/gi, '').replace(/url\s*\([^)]*\)/gi, '').replace(/(^|})\s*([^{}]+)\{/g, (_m, boundary: string, selector: string) => {
    const safe = selector.split(',').map((s) => `[data-canvas-code] ${s.trim().replace(/(^|\s)(html|body|:root)(?=\s|$)/gi, '$1')}`).join(', ')
    return `${boundary}${safe}{`
  }).replace(/[<>]/g, '')
}
