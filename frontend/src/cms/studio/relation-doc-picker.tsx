import { useCallback } from 'react';
import { ChoiceRow } from './choice-row';
import { cmsContent } from '../api/cms-content-client';
import { useCmsQuery } from '@/cms/hooks/use-cms-query';
import type { CmsDocument } from '../types';
export function RelationDocPicker({ siteSlug, entityUid, value, onChange }: { siteSlug: string; entityUid: string; value: unknown; onChange: (value: unknown) => void }) {
  const query = useCmsQuery(useCallback((signal: AbortSignal) => cmsContent.list(siteSlug, entityUid, { status: 'all', limit: 50 }, signal), [siteSlug, entityUid]), `relation:${siteSlug}:${entityUid}`);
  const docs = query.data?.items ?? []; const selected = Array.isArray(value) ? value.map(String) : value ? [String(value)] : [];
  const labels = docs.map((doc) => doc.slug ?? doc.id);
  const change = (label: string) => { const doc = docs.find((item: CmsDocument) => (item.slug ?? item.id) === label); if (!doc) return; onChange(selected.includes(doc.id) ? selected.filter((id) => id !== doc.id) : [...selected, doc.id]); };
  return <ChoiceRow options={labels} selected={docs.find((doc) => selected.includes(doc.id))?.slug ?? ''} onSelect={change} />;
}
