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
      <Tabs.Screen name="cards" options={{ title: 'Cartes' }} />
      <Tabs.Screen name="content/[entityUid]" options={{ title: 'Contenus', href: null }} />
      <Tabs.Screen name="pages" options={{ title: 'Pages' }} />
      <Tabs.Screen name="ai" options={{ title: 'IA' }} />
    </Tabs>
  );
}
