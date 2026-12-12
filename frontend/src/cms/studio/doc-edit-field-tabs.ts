import type { CmsField } from '../types';

const DEFAULT_TABS = ['Contenu', 'SEO & Partage', 'Relations & API'];

export function docEditFieldTab(field: CmsField & { tab?: string }): string {
  const layout = field.uiHints?.__craft as { tabName?: unknown } | undefined;
  const tab = field.tab ?? layout?.tabName;
  return typeof tab === 'string' && tab.trim() ? tab.trim() : 'Contenu';
}

export function docEditTabs(fields: CmsField[]): string[] {
  return [...new Set([...DEFAULT_TABS, ...fields.map((field) => docEditFieldTab(field))])];
}
