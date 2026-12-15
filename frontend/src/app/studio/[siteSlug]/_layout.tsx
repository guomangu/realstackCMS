import { guardStudioScreen } from '@/components/site-build-guard';
import { Tabs, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Platform, View, useWindowDimensions } from 'react-native';
import { useTheme } from '@/hooks/use-theme';
import { cmsAuth } from '@/cms/api/cms-auth-client';
import { StudioSiteSlugProvider, useStudioSiteSlugSource } from '@/cms/studio/use-studio-site-slug';
import { StudioTabIcon } from '@/cms/studio/tab-icons';
import { ErrorBoundaryView } from '@/components/ErrorBoundaryView';
import { CraftSidebar } from '@/cms/studio/craft-sidebar';
export function ErrorBoundary({ error, retry }: { error: Error; retry: () => void }) {
  return <ErrorBoundaryView error={error} retry={retry} />;
}
/** Six primary tabs stay visible; secondary tools remain reachable from the Studio sidebar.
 * Wait for siteSlug before mounting screens to prevent requests to an undefined site.
 */
function StudioSiteLayout() {
  const theme = useTheme();
  const router = useRouter();
  const siteSlug = useStudioSiteSlugSource();
  const [sessionSlug, setSessionSlug] = useState<string | null>(null);
  const { width } = useWindowDimensions();
  const [sidebarWidth, setSidebarWidth] = useState(240);
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onWidth = (event: Event) => setSidebarWidth((event as CustomEvent<number>).detail);
    window.addEventListener('craft-sidebar-width', onWidth);
    return () => window.removeEventListener('craft-sidebar-width', onWidth);
  }, []);
  useEffect(() => {
    if (!siteSlug) return;
    let active = true;
    cmsAuth.session().then((session) => {
      if (!active) return;
      if (!session.authenticated) router.replace('/login');
      else setSessionSlug(siteSlug);
    }).catch(() => { if (active) router.replace('/login'); });
    return () => { active = false; };
  }, [siteSlug, router]);
  useEffect(() => {
    if (siteSlug) return;
    const timer = setTimeout(() => router.replace('/studio'), 2_000);
    return () => clearTimeout(timer);
  }, [siteSlug, router]);
  if (!siteSlug || sessionSlug !== siteSlug) return <View style={{ flex: 1, backgroundColor: theme.background }} />;
  return (
    <StudioSiteSlugProvider slug={siteSlug}>
      <View style={{ flex: 1 }}>
      <CraftSidebar slug={siteSlug} />
      <View style={{ flex: 1, paddingLeft: Platform.OS === 'web' && width >= 760 ? sidebarWidth : 0 }}>
      <Tabs
        screenOptions={{
          tabBarActiveTintColor: theme.accent,
          tabBarInactiveTintColor: theme.textSecondary,
          tabBarActiveBackgroundColor: theme.backgroundSelected,
          tabBarLabelStyle: { fontWeight: '600' },
          tabBarStyle: Platform.OS === 'web' ? { display: 'none' } : { backgroundColor: theme.surface, borderTopColor: theme.border },
          headerShown: false,
        }}>
        <Tabs.Screen name="entries" options={{ title: 'Entrées', tabBarButton: () => null }} /><Tabs.Screen name="entities" options={{ title: 'Entités', tabBarIcon: ({ color }) => <StudioTabIcon name="entities" color={color} /> }} /><Tabs.Screen name="views" options={{ title: 'Vues', tabBarIcon: ({ color }) => <StudioTabIcon name="views" color={color} /> }} /><Tabs.Screen name="cards" options={{ title: 'Cartes', tabBarIcon: ({ color }) => <StudioTabIcon name="cards" color={color} /> }} /><Tabs.Screen name="pages" options={{ title: 'Pages', tabBarIcon: ({ color }) => <StudioTabIcon name="pages" color={color} /> }} /><Tabs.Screen name="media" options={{ title: 'Médias', tabBarIcon: ({ color }) => <StudioTabIcon name="media" color={color} /> }} /><Tabs.Screen name="plus" options={{ title: 'Plus', tabBarIcon: ({ color }) => <StudioTabIcon name="plus" color={color} /> }} />
        <Tabs.Screen name="analytics" options={{ title: 'Statistiques', tabBarButton: () => null }} /><Tabs.Screen name="commerce" options={{ title: 'Commerce', tabBarButton: () => null }} /><Tabs.Screen name="crm" options={{ title: 'CRM et infolettres', tabBarButton: () => null }} /><Tabs.Screen name="bookings" options={{ title: 'Réservations', tabBarButton: () => null }} /><Tabs.Screen name="connectors" options={{ title: 'Connecteurs', tabBarButton: () => null }} /><Tabs.Screen name="automations" options={{ title: 'Automatisations', tabBarButton: () => null }} /><Tabs.Screen name="subscriptions" options={{ title: 'Abonnements', tabBarButton: () => null }} /><Tabs.Screen name="courses" options={{ title: 'Cours', tabBarButton: () => null }} /><Tabs.Screen name="tickets" options={{ title: 'Assistance', tabBarButton: () => null }} /><Tabs.Screen name="events" options={{ title: 'Événements', tabBarButton: () => null }} /><Tabs.Screen name="flags" options={{ title: 'Confidentialité et RGPD', tabBarButton: () => null }} />
        <Tabs.Screen name="affiliates" options={{ title: 'Affiliés', tabBarButton: () => null }} /><Tabs.Screen name="roadmap" options={{ title: 'Roadmap', tabBarButton: () => null }} />
        <Tabs.Screen name="jobs" options={{ title: 'Emplois', tabBarButton: () => null }} /><Tabs.Screen name="galleries" options={{ title: 'Galeries', tabBarButton: () => null }} /><Tabs.Screen name="api-keys" options={{ title: 'Clés API', tabBarButton: () => null }} />
        <Tabs.Screen name="quotes" options={{ title: 'Devis', tabBarButton: () => null }} /><Tabs.Screen name="surveys" options={{ title: 'Sondages NPS', tabBarButton: () => null }} /><Tabs.Screen name="vault" options={{ title: 'Coffre sécurisé', tabBarButton: () => null }} /><Tabs.Screen name="classifieds" options={{ title: 'Annonces', tabBarButton: () => null }} /><Tabs.Screen name="certificates" options={{ title: 'Certificats', tabBarButton: () => null }} /><Tabs.Screen name="emails" options={{ title: 'Campagnes e-mail', tabBarButton: () => null }} /><Tabs.Screen name="esign" options={{ title: 'Signatures électroniques', tabBarButton: () => null }} /><Tabs.Screen name="redirects" options={{ title: 'Redirections', tabBarButton: () => null }} /><Tabs.Screen name="licenses" options={{ title: 'Licences', tabBarButton: () => null }} /><Tabs.Screen name="podcasts" options={{ title: 'Podcasts', tabBarButton: () => null }} /><Tabs.Screen name="status-page" options={{ title: 'Page de statut', tabBarButton: () => null }} /><Tabs.Screen name="experiments" options={{ title: 'Tests A/B', tabBarButton: () => null }} /><Tabs.Screen name="social" options={{ title: 'Réseaux sociaux', tabBarButton: () => null }} /><Tabs.Screen name="portal" options={{ title: 'Portail client', tabBarButton: () => null }} /><Tabs.Screen name="invoices" options={{ title: 'Factures', tabBarButton: () => null }} /><Tabs.Screen name="geo-locator" options={{ title: 'Géolocalisation', tabBarButton: () => null }} /><Tabs.Screen name="consent" options={{ title: 'Consentement', tabBarButton: () => null }} /><Tabs.Screen name="feedback" options={{ title: 'Feedback', tabBarButton: () => null }} /><Tabs.Screen name="smart-tables" options={{ title: 'Tableaux', tabBarButton: () => null }} /><Tabs.Screen name="brand-kit" options={{ title: 'Identité de marque', tabBarButton: () => null }} /><Tabs.Screen name="webhook-portal" options={{ title: 'Portail webhook', tabBarButton: () => null }} /><Tabs.Screen name="onboarding" options={{ title: 'Prise en main', tabBarButton: () => null }} /><Tabs.Screen name="task-runner" options={{ title: 'File des tâches', tabBarButton: () => null }} /><Tabs.Screen name="loyalty" options={{ title: 'Loyalty', tabBarButton: () => null }} /><Tabs.Screen name="importers" options={{ title: 'Importations', tabBarButton: () => null }} />
        <Tabs.Screen name="gamification" options={{ title: 'Badges', tabBarButton: () => null }} /><Tabs.Screen name="qa" options={{ title: 'Forum questions-réponses', tabBarButton: () => null }} /><Tabs.Screen name="fundraisers" options={{ title: 'Financement participatif', tabBarButton: () => null }} /><Tabs.Screen name="chat" options={{ title: 'Chat', tabBarButton: () => null }} /><Tabs.Screen name="scheduler" options={{ title: 'Calendrier éditorial', tabBarButton: () => null }} /><Tabs.Screen name="knowledge" options={{ title: 'Glossaire & FAQ', tabBarButton: () => null }} /><Tabs.Screen name="directory" options={{ title: 'Annuaire', tabBarButton: () => null }} /><Tabs.Screen name="shortlinks" options={{ title: 'Liens courts', tabBarButton: () => null }} /><Tabs.Screen name="alerts" options={{ title: 'Health Alerts', tabBarButton: () => null }} /><Tabs.Screen name="seo-audit" options={{ title: 'SEO & a11y', tabBarButton: () => null }} />
        <Tabs.Screen name="content/[entityUid]" options={{ title: 'Contenus', tabBarButton: () => null }} />
        <Tabs.Screen name="components" options={{ title: 'Composants', tabBarButton: () => null }} />
        <Tabs.Screen name="releases" options={{ title: 'Versions', tabBarButton: () => null }} />
        <Tabs.Screen name="team" options={{ title: 'Équipe', tabBarButton: () => null }} />
        <Tabs.Screen name="domains" options={{ title: 'Domaines', tabBarButton: () => null }} />
        <Tabs.Screen name="theme" options={{ title: 'Thème & Variables', tabBarButton: () => null }} />
        <Tabs.Screen name="webhooks" options={{ title: 'Webhooks', tabBarButton: () => null }} />
        <Tabs.Screen name="forms" options={{ title: 'Formulaires', tabBarButton: () => null }} />
        <Tabs.Screen name="mobile" options={{ title: 'Mobile', tabBarButton: () => null }} />
        <Tabs.Screen name="ai" options={{ title: 'IA', tabBarButton: () => null }} />
        <Tabs.Screen name="plugins" options={{ title: 'Extensions', tabBarButton: () => null }} />
        <Tabs.Screen name="plugin/[name]" options={{ tabBarButton: () => null }} />
        <Tabs.Screen name="workflows" options={{ tabBarButton: () => null }} />
        <Tabs.Screen name="api-mapper" options={{ tabBarButton: () => null }} />
        <Tabs.Screen name="flows" options={{ tabBarButton: () => null }} />
        <Tabs.Screen name="graphql" options={{ tabBarButton: () => null }} /><Tabs.Screen name="staging" options={{ tabBarButton: () => null }} />
        <Tabs.Screen name="audit-logs" options={{ tabBarButton: () => null }} />
        <Tabs.Screen name="transfer" options={{ tabBarButton: () => null }} />
        <Tabs.Screen name="end-users" options={{ tabBarButton: () => null }} />
        <Tabs.Screen name="settings" options={{ tabBarButton: () => null }} />
        <Tabs.Screen name="canvas" options={{ title: 'Canvas', tabBarButton: () => null }} />
        <Tabs.Screen name="taxonomies" options={{ title: 'Taxonomies', tabBarButton: () => null }} />
        <Tabs.Screen name="code-components" options={{ title: 'Code Components', tabBarButton: () => null }} />
        <Tabs.Screen name="index" options={{ tabBarButton: () => null }} /><Tabs.Screen name="dashboard" options={{ tabBarButton: () => null }} /><Tabs.Screen name="utilities" options={{ tabBarButton: () => null }} />
      </Tabs>
      </View>
      </View>
    </StudioSiteSlugProvider>
  );
}
export default guardStudioScreen(StudioSiteLayout);
