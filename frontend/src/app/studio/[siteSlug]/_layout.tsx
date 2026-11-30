import { Tabs } from 'expo-router';
import { useTheme } from '@/hooks/use-theme';

/** Barre translucide du Studio : Entit\u00e9s | Cartes | Contenus | Pages | IA. */
export default function StudioSiteLayout() {
  const theme = useTheme();
  return (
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
  );
}
