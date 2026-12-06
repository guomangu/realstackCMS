import { useCallback } from 'react';
import { useStudioSiteSlug } from '@/cms/studio/use-studio-site-slug';
import { AsyncSection } from '@/components/async-section';
import { GlassSurface } from '@/components/glass-surface';
import { ThemedText } from '@/components/themed-text';
import { ScreenShell } from '@/cms/studio/screen-shell';
import { useCmsQuery } from '@/cms/hooks/use-cms-query';
import { cmsWorkflows } from '@/cms/api/cms-workflows-client';
export default function WorkflowsScreen() {
  const slug = useStudioSiteSlug();
  const query = useCmsQuery(useCallback((signal: AbortSignal) => cmsWorkflows.list(slug, signal), [slug]), `workflows:${slug}`);
  return <ScreenShell title="Workflows"><AsyncSection loading={query.loading} error={query.error} isEmpty={!query.data?.items.length} loadingLabel="Chargement…" emptyTitle="Aucun workflow" emptyDescription="Les étapes de validation apparaîtront ici." onRetry={query.reload}>{(query.data?.items ?? []).map((flow) => <GlassSurface key={flow.id}><ThemedText type="smallBold">{flow.name}</ThemedText>{flow.stages.map((stage) => <ThemedText key={stage.id}>{stage.position + 1}. {stage.name}</ThemedText>)}</GlassSurface>)}</AsyncSection></ScreenShell>;
}
