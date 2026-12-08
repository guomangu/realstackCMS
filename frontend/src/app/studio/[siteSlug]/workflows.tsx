import { useCallback, useState } from 'react';
import { StudioBtn } from '@/cms/studio/studio-btn';
import { View } from 'react-native';
import { useStudioSiteSlug } from '@/cms/studio/use-studio-site-slug';
import { AsyncSection } from '@/components/async-section';
import { ThemedText } from '@/components/themed-text';
import { ScreenShell } from '@/cms/studio/screen-shell';
import { useCmsQuery } from '@/cms/hooks/use-cms-query';
import { cmsWorkflows } from '@/cms/api/cms-workflows-client';
import { cmsAdmin } from '@/cms/api/cms-admin-client';
import { WorkflowEditor } from '@/cms/studio/workflow-editor';
import type { WorkflowDef } from '@/cms/types-parity';
export default function WorkflowsScreen() {
  const slug = useStudioSiteSlug(); const [editing, setEditing] = useState<WorkflowDef | null | undefined>(undefined);
  const query = useCmsQuery(useCallback((signal: AbortSignal) => cmsWorkflows.list(slug, signal), [slug]), `workflows:${slug}`);
  const entities = useCmsQuery(useCallback((signal: AbortSignal) => cmsAdmin.listEntityTypes(slug, signal), [slug]), `entity-types:${slug}`);
  return <ScreenShell title="Circuits de validation"><StudioBtn onPress={() => setEditing(null)}><ThemedText>+ Créer un workflow</ThemedText></StudioBtn>
    {editing !== undefined ? <WorkflowEditor siteSlug={slug} workflow={editing} entities={(entities.data?.items ?? []).map((entity) => entity.uid)} onSaved={() => { setEditing(undefined); query.reload(); }} onCancel={() => setEditing(undefined)} /> : null}
    <AsyncSection loading={query.loading} error={query.error} isEmpty={!query.data?.items.length} loadingLabel="Chargement…" emptyTitle="Aucun workflow" emptyDescription="Créez les étapes de validation de vos contenus." onRetry={query.reload}>{(query.data?.items ?? []).map((flow) => <View key={flow.id}><StudioBtn onPress={() => setEditing(flow)}><ThemedText type="smallBold">{flow.name} · Modifier</ThemedText></StudioBtn>{flow.stages.map((stage) => <ThemedText key={stage.id}>{stage.position + 1}. {stage.name}</ThemedText>)}</View>)}</AsyncSection>
  </ScreenShell>;
}
