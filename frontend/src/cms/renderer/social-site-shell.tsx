import type { ReactNode } from 'react';
import { SiteLink as Link } from '@/components/site-link';
import { Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { SocialSearchDrawer } from './social-search-drawer';
import { SocialStoryTray } from './social-story-tray';

export function SocialSiteShell({ siteSlug, siteName, detail, children }: { siteSlug: string; siteName: string; detail: boolean; children: ReactNode }) {
  const { width } = useWindowDimensions(), desktop = width >= 900;
  return <View testID="social-site-shell" style={[styles.root, desktop ? null : styles.mobileRoot]}>
    {desktop ? <View style={styles.sidebar}><ThemedText accessibilityLabel={siteName} type="title" style={styles.brand}>Social</ThemedText><SocialSearchDrawer siteSlug={siteSlug}/><SocialNavigation siteSlug={siteSlug}/></View> : <View style={styles.mobileHeader}><ThemedText accessibilityLabel={siteName} type="smallBold">Social</ThemedText><SocialSearchDrawer siteSlug={siteSlug}/></View>}
    <View style={styles.main}><ScrollView contentContainerStyle={styles.scroll}>
      <View testID={detail ? 'social-post-detail' : 'social-home-feed'} style={detail ? styles.post : styles.feed}>{!detail ? <SocialStoryTray siteSlug={siteSlug}/> : null}{children}</View>
    </ScrollView>{!desktop ? <SocialNavigation siteSlug={siteSlug} compact/> : null}</View>
  </View>;
}
function SocialNavigation({ siteSlug, compact = false }: { siteSlug: string; compact?: boolean }) {
  return <View accessibilityRole={'navigation' as never} accessibilityLabel="Navigation sociale" style={[styles.navigation, compact ? styles.compactNavigation : null]}>
    <SocialLink href={`/s/${siteSlug}`} label="Accueil"/><SocialLink href={`/s/${siteSlug}/compte`} label="Mon compte"/>
  </View>;
}
function SocialLink({ href, label }: { href: string; label: string }) {
  return <Link href={href as never} asChild><Pressable accessibilityRole="link" style={styles.link}><ThemedText type="smallBold">{label}</ThemedText></Pressable></Link>;
}
const styles = StyleSheet.create({
  root: { flex: 1, flexDirection: 'row', backgroundColor: '#faf9f6' }, mobileRoot: { flexDirection: 'column' }, sidebar: { width: 220, padding: 24, gap: 30, borderRightWidth: 1, borderColor: '#e7e5e4' }, brand: { fontSize: 27, lineHeight: 34, color: '#26231f' },
  navigation: { gap: 10, padding: 14 }, compactNavigation: { flexDirection: 'row', justifyContent: 'space-around', paddingBottom: 18, borderTopWidth: 1, borderColor: '#e7e5e4' }, link: { minHeight: 46, justifyContent: 'center', paddingHorizontal: 14, borderRadius: 12 }, main: { flex: 1, minWidth: 0 }, scroll: { alignItems: 'center', paddingHorizontal: 16, paddingTop: 24, paddingBottom: 40 },
  feed: { width: '100%', maxWidth: 640, gap: 18 }, post: { width: '100%', maxWidth: 680, gap: 16, padding: 18, borderWidth: 1, borderColor: '#e7e5e4', borderRadius: 18, backgroundColor: '#fff' }, mobileHeader: { display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 14, borderBottomWidth: 1, borderColor: '#e7e5e4' },
});
