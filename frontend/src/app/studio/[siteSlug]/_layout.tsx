import { Tabs, useRouter } from 'expo-router';
import { useEffect } from 'react';
import { View } from 'react-native';

import { useTheme } from '@/hooks/use-theme';
import { StudioSiteSlugProvider, useStudioSiteSlugSource } from '@/cms/studio/use-studio-site-slug';

/**
 * Barre translucide du Studio : Entités | Cartes | Contenus | Pages | IA.
 * Tant que le routeur n'a pas fourni `siteSlug`, aucun écran enfant n'est monté :
 * les pages fetcheraient `/api/v1/admin/sites/undefined/...` (404). Si le paramètre
 * reste absent (URL invalide), retour au hub /studio.
 */
export default function StudioSiteLayout() {
  const theme = useTheme();
  const router = useRouter();
  const siteSlug = useStudioSiteSlugSource();

  useEffect(() => {
    if (siteSlug) return;
    const timer = setTimeout(() => router.replace('/studio'), 2_000);
    return () => clearTimeout(timer);
  }, [siteSlug, router]);

  if (!siteSlug) return <View style={{ flex: 1, backgroundColor: theme.background }} />;

  return (
    <StudioSiteSlugProvider slug={siteSlug}>
      <Tabs
        screenOptions={{
          tabBarActiveTintColor: theme.accent,
          tabBarInactiveTintColor: theme.textSecondary,
          tabBarStyle: { backgroundColor: theme.background, borderTopColor: theme.glassBorder },
          headerShown: false,
        }}>
        <Tabs.Screen name="entities" options={{ title: 'Entités' }} />
        <Tabs.Screen name="components" options={{ title: 'Composants' }} />
        <Tabs.Screen name="releases" options={{ title: 'Releases' }} />
        <Tabs.Screen name="cards" options={{ title: 'Cartes' }} />
        <Tabs.Screen name="content/[entityUid]" options={{ title: 'Contenus', href: null }} />
        <Tabs.Screen name="pages" options={{ title: 'Pages' }} />
        <Tabs.Screen name="views" options={{ title: 'Vues' }} />
        <Tabs.Screen name="media" options={{ title: 'Médias' }} />
        <Tabs.Screen name="team" options={{ title: 'Équipe' }} />
        <Tabs.Screen name="domains" options={{ title: 'Domaines' }} />
        <Tabs.Screen name="webhooks" options={{ title: 'Webhooks' }} />
        <Tabs.Screen name="mobile" options={{ title: 'Mobile' }} />
        <Tabs.Screen name="ai" options={{ title: 'IA' }} />
        <Tabs.Screen name="plugins" options={{ title: 'Extensions' }} />
        <Tabs.Screen name="plugin/[name]" options={{ href: null }} />
      </Tabs>
    </StudioSiteSlugProvider>
  );
}
