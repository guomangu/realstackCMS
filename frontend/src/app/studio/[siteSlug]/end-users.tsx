import { useCallback } from 'react';
import { useStudioSiteSlug } from '@/cms/studio/use-studio-site-slug';
import { AsyncSection } from '@/components/async-section';
import { ThemedText } from '@/components/themed-text';
import { ScreenShell } from '@/cms/studio/screen-shell';
import { useCmsQuery } from '@/cms/hooks/use-cms-query';
import { cmsEndUsers } from '@/cms/api/cms-end-users-client';
export default function EndUsersScreen() {
  const slug = useStudioSiteSlug();
  const users = useCmsQuery(useCallback((signal: AbortSignal) => cmsEndUsers.list(slug, signal), [slug]), `end-users:${slug}`);
  return <ScreenShell title="Utilisateurs finaux"><AsyncSection loading={users.loading} error={users.error} isEmpty={!users.data?.items.length} loadingLabel="Chargement…" emptyTitle="Aucun utilisateur" emptyDescription="Les comptes de vos visiteurs apparaîtront ici." onRetry={users.reload}>{(users.data?.items ?? []).map((user) => <ThemedText key={user.id}>{user.email}</ThemedText>)}</AsyncSection></ScreenShell>;
}
