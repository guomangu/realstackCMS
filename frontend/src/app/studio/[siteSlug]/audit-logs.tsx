import { useCallback } from 'react';
import { useStudioSiteSlug } from '@/cms/studio/use-studio-site-slug';
import { AsyncSection } from '@/components/async-section';
import { ThemedText } from '@/components/themed-text';
import { ScreenShell } from '@/cms/studio/screen-shell';
import { useCmsQuery } from '@/cms/hooks/use-cms-query';
import { cmsAudit } from '@/cms/api/cms-audit-client';
export default function AuditLogsScreen() {
  const slug = useStudioSiteSlug();
  const query = useCmsQuery(useCallback((signal: AbortSignal) => cmsAudit.list(slug, '', signal), [slug]), `audit:${slug}`);
  return <ScreenShell title="Journal d’activité"><AsyncSection loading={query.loading} error={query.error} isEmpty={!query.data?.items.length} loadingLabel="Chargement…" emptyTitle="Aucune activité" emptyDescription="Les actions récentes apparaîtront ici." onRetry={query.reload}>{(query.data?.items ?? []).map((entry) => <ThemedText key={entry.id}>{entry.createdAt} — {entry.action} {entry.actor ?? ''}</ThemedText>)}</AsyncSection></ScreenShell>;
}
