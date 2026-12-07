export type PopularPage = { path: string; views: number }
export const renderPopularPagesHtml = (pages: PopularPage[], title = 'Popular pages'): string => `<section><h2>${escapeHtml(title)}</h2><ol>${pages.map(p => `<li><a href="${escapeHtml(p.path)}">${escapeHtml(p.path)}</a> <span>${p.views}</span></li>`).join('')}</ol></section>`
export type CatalogProduct = { title: string; slug: string; description?: string; priceCents: number; currency?: string }
export const renderProductCatalogHtml = (products: CatalogProduct[], title = 'Products'): string => `<section><h2>${escapeHtml(title)}</h2><ul>${products.map(p => `<li><a href="/products/${escapeHtml(p.slug)}">${escapeHtml(p.title)}</a> <span>${(p.priceCents / 100).toFixed(2)} ${escapeHtml(p.currency || 'EUR')}</span></li>`).join('')}</ul></section>`
const escapeHtml = (value: string): string => value.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!))
