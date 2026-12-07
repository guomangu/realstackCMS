import { useEffect, useMemo, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { cmsAdmin } from '@/cms/api/cms-admin-client';
import { cmsCraft } from '@/cms/api/cms-craft-client';
import { ThemedText } from '@/components/themed-text';
import { craftTokens } from '@/constants/craft-tokens';
import { craftSidebarGroups } from './craft-sidebar-data';
import { CraftLauncher } from './craft-launcher';
import { cmsHeadlessCollab } from '@/cms/api/cms-headless-collab-client';
import { cmsAuth } from '@/cms/api/cms-auth-client';

type Entity = { uid: string; displayName: string; name?: string };
type SavedView = { id: string; name: string; entityUid?: string };
export function CraftSidebar({ slug }: { slug: string }) {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const mobile = width < 760;
  const [open, setOpen] = useState(false);
  const [launcher, setLauncher] = useState(false);
  const [entriesOpen, setEntriesOpen] = useState(true);
  const [entities, setEntities] = useState<Entity[]>([]);
  const [views, setViews] = useState<SavedView[]>([]);
  const [mentions, setMentions] = useState(0);
  const groups = useMemo(() => craftSidebarGroups(slug), [slug]);
  useEffect(() => {
    let active = true;
    Promise.all([cmsAdmin.listEntityTypes(slug), cmsCraft.listViews(slug)])
      .then(([types, saved]) => { if (active) { setEntities(types.items); setViews(saved.items); } })
      .catch(() => { if (active) { setEntities([]); setViews([]); } });
    return () => { active = false; };
  }, [slug]);
  useEffect(() => { void cmsAuth.me().then(({ user }) => user ? cmsHeadlessCollab.unreadMentions(slug, user.id) : { items: [] }).then(result => setMentions(result.items.length)).catch(() => setMentions(0)); }, [slug]);
  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault(); setLauncher(value => !value);
      }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, []);
  const go = (route: string) => {
    router.push(`/studio/${slug}/${route}` as never); setOpen(false); setLauncher(false);
  };
  return <View testID="craft-sidebar">
    <Pressable accessibilityRole="button" accessibilityLabel="Toggle Studio navigation" style={[styles.menu, !mobile && styles.hide]} onPress={() => setOpen(value => !value)}>
      <ThemedText>{open ? '×' : '☰'}</ThemedText>
    </Pressable>
    <View style={[styles.rail, mobile && !open && styles.hidden, mobile && styles.drawer]}>
      <Pressable accessibilityRole="button" accessibilityLabel="Search Studio features" onPress={() => setLauncher(true)} style={styles.search}><ThemedText>⌕  Rechercher · ⌘K</ThemedText><ThemedText>Mentions · {mentions}</ThemedText></Pressable>
      <ScrollView>
        {groups.map(group => <View key={group.title}>
          {group.title === 'Entrées' ? <Pressable accessibilityRole="button" accessibilityState={{ expanded: entriesOpen }} onPress={() => setEntriesOpen(value => !value)}><ThemedText style={styles.group}>{entriesOpen ? '▾' : '▸'} {group.title}</ThemedText></Pressable> : <ThemedText accessibilityRole="header" style={styles.group}>{group.title}</ThemedText>}
          {group.title === 'Entrées' && entriesOpen && entities.map(entity => <Pressable accessibilityRole="link" accessibilityLabel={entity.displayName || entity.name || entity.uid} key={entity.uid} style={styles.link} onPress={() => go(`content/${entity.uid}`)}><ThemedText>{entity.displayName || entity.name || entity.uid}</ThemedText></Pressable>)}
          {group.title === 'Entrées' && entriesOpen && views.map(view => <Pressable accessibilityRole="link" accessibilityLabel={`Saved view ${view.name}`} key={view.id} style={styles.saved} onPress={() => go(`views?craftView=${encodeURIComponent(view.id)}`)}><ThemedText>▤ {view.name}</ThemedText></Pressable>)}
          {group.items.map((item, index) => <Pressable accessibilityRole="link" accessibilityLabel={item.label} key={`${item.route}-${item.label}-${index}`} style={styles.link} onPress={() => go(item.route)}><ThemedText>{item.label}</ThemedText></Pressable>)}
        </View>)}
      </ScrollView>
    </View>
    <CraftLauncher visible={launcher} slug={slug} onClose={() => setLauncher(false)} onSelect={go} />
  </View>;
}
const styles = StyleSheet.create({
  rail: { position: 'absolute', zIndex: 5, left: 0, top: 0, bottom: 0, width: 240, padding: 16, backgroundColor: craftTokens.card, borderRightWidth: 1, borderColor: craftTokens.border },
  drawer: { top: 56 }, hidden: { display: 'none' }, hide: { display: 'none' }, menu: { position: 'absolute', zIndex: 7, top: 4, left: 8, minHeight: 40, justifyContent: 'center', paddingHorizontal: 10 },
  search: { padding: 10, borderWidth: 1, borderColor: craftTokens.border }, group: { fontWeight: '700', marginTop: 16 }, link: { paddingVertical: 8, paddingLeft: 8 }, saved: { paddingVertical: 7, paddingLeft: 20 },
});
