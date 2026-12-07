export type PopularPage = { path: string; views: number }
export const renderPopularPagesHtml = (pages: PopularPage[], title = 'Popular pages'): string => `<section><h2>${escapeHtml(title)}</h2><ol>${pages.map(p => `<li><a href="${escapeHtml(p.path)}">${escapeHtml(p.path)}</a> <span>${p.views}</span></li>`).join('')}</ol></section>`
const escapeHtml = (value: string): string => value.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!))
