import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { Link, usePathname, useRouter } from 'expo-router';
import { cmsAdmin } from '@/cms/api/cms-admin-client';
import { cmsCraft } from '@/cms/api/cms-craft-client';
import { ThemedText } from '@/components/themed-text';
import { craftTokens } from '@/constants/craft-tokens';
import { craftSidebarGroups } from './craft-sidebar-data';
import { CraftLauncher } from './craft-launcher';
import { cmsHeadlessCollab } from '@/cms/api/cms-headless-collab-client';
import { cmsAuth } from '@/cms/api/cms-auth-client';
import { listAdminTasks } from '@/cms/api/cms-task-runner-client';
import { CraftSiteSwitcher } from './craft-site-switcher';
import { NotificationInboxDrawer } from './notification-inbox-drawer';
import { ThemeOverrideContext } from '@/hooks/theme-override-context';
import { useColorScheme } from '@/hooks/use-color-scheme';
type Entity = { uid: string; displayName: string; name?: string };
type SavedView = { id: string; name: string; entityUid?: string };
export function CraftSidebar({ slug }: { slug: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const { width } = useWindowDimensions();
  const mobile = width < 760, currentPathname = pathname.replace(/\/+$/, '');
  const systemScheme=useColorScheme();
  const [open, setOpen] = useState(false);
  const [collapsed,setCollapsed]=useState(false);
  const [launcher, setLauncher] = useState(false);
  const [closedGroups, setClosedGroups] = useState<string[]>([]);
  const [tasks,setTasks]=useState<{id:string;name:string;status:string}[]>([]);
  const [user,setUser]=useState('');
  const [inbox,setInbox]=useState(false);
  const [userMenuOpen,setUserMenuOpen]=useState(false);
  const themeMode=useSyncExternalStore(callback=>{if(typeof window==='undefined')return()=>{};window.addEventListener('craft-theme-mode',callback);return()=>window.removeEventListener('craft-theme-mode',callback)},()=>typeof window==='undefined'?'System':((localStorage.getItem('craft-theme-mode')??'system').replace(/^./,m=>m.toUpperCase()) as 'System'|'Light'|'Dark'),()=>'System');
  const dark=themeMode==='Dark'||(themeMode==='System'&&systemScheme==='dark');
  const [entities, setEntities] = useState<Entity[]>([]);
  const [views, setViews] = useState<SavedView[]>([]);
  const [mentions, setMentions] = useState(0);
  const groups = useMemo(() => craftSidebarGroups(slug), [slug]);
  const go = useCallback((route: string) => {
    if (route === '__toggle_theme') { const current = typeof window === 'undefined' ? 'light' : localStorage.getItem('craft-theme-mode') ?? 'system', next = current === 'dark' ? 'light' : 'dark';
      if (typeof window !== 'undefined') { localStorage.setItem('craft-theme-mode', next); window.dispatchEvent(new CustomEvent('craft-theme-mode', { detail: next })); }
    } else if (route === '__new_entry') {
      const entity = entities.find((item) => item.uid && (item as Entity & { kind?: string }).kind !== 'single') ?? entities[0]; router.push(entity ? `/studio/${slug}/content/${entity.uid}` as never : `/studio/${slug}/entities` as never);
    } else router.push(`/studio/${slug}/${route}` as never);
    setOpen(false); setLauncher(false);
  }, [router, slug, entities]);
  useEffect(() => {
    let active = true;
    Promise.all([cmsAdmin.listEntityTypes(slug), cmsCraft.listViews(slug)])
      .then(([types, saved]) => { if (active) { setEntities(types.items); setViews(saved.items); } })
      .catch(() => { if (active) { setEntities([]); setViews([]); } });
    return () => { active = false; };
  }, [slug]);
  useEffect(() => { void cmsAuth.me().then(({user}) => { setUser(user?.displayName || user?.email || 'Profil'); return user ? cmsHeadlessCollab.unreadMentions(slug,user.id) : {items:[]}; }).then(result=>setMentions(result.items.length)).catch(()=>setMentions(0)); }, [slug]);
  useEffect(()=>{let alive=true; const load=()=>void listAdminTasks(slug).then(r=>{if(alive)setTasks(r.items.slice(0,4))}).catch(()=>{});load();const timer=setInterval(load,15000);return()=>{alive=false;clearInterval(timer)}},[slug]);
  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey)) return;
      if(event.key.toLowerCase()==='k'){event.preventDefault();setLauncher(value=>!value)}
      if(event.key.toLowerCase()==='i'){event.preventDefault();go('ai')}
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [go]);
  const chooseTheme=(mode:'System'|'Light'|'Dark')=>{if(typeof window!=='undefined'){localStorage.setItem('craft-theme-mode',mode.toLowerCase());window.dispatchEvent(new CustomEvent('craft-theme-mode',{detail:mode.toLowerCase()}))}};
  const toggleRail=()=>setCollapsed(value=>{const next=!value;if(typeof window!=='undefined')window.dispatchEvent(new CustomEvent('craft-sidebar-width',{detail:next?64:240}));return next});
  const override=themeMode==='Dark'?{background:craftTokens.dark.canvas,backgroundElement:craftTokens.dark.card,surface:craftTokens.dark.card,border:craftTokens.dark.border,text:craftTokens.dark.text,textSecondary:craftTokens.dark.muted,accent:craftTokens.dark.accent}:themeMode==='Light'?{background:craftTokens.canvas,backgroundElement:craftTokens.card,surface:craftTokens.card,border:craftTokens.border,text:craftTokens.text,textSecondary:craftTokens.muted,accent:craftTokens.accent}:null;
  return <ThemeOverrideContext.Provider value={override}><View testID="craft-sidebar" pointerEvents="box-none" style={styles.viewport}>
    <Pressable accessibilityRole="button" accessibilityLabel="Toggle Studio navigation" accessibilityState={{expanded:open}} aria-expanded={open} style={StyleSheet.flatten([styles.menu, !mobile && styles.hide])} onPress={() => setOpen(value => !value)}>
      <ThemedText>{open ? '×' : '☰'}</ThemedText>
    </Pressable>
    <View role={'navigation' as never} aria-label="Navigation Studio" style={StyleSheet.flatten([styles.rail, dark&&{backgroundColor:craftTokens.dark.card,borderColor:craftTokens.dark.border}, {width:collapsed?64:240}, mobile && !open && styles.hidden, mobile && styles.drawer])}>
      <CraftSiteSwitcher slug={slug} />
      <Pressable accessibilityRole="button" accessibilityLabel="Boîte de réception" onPress={()=>setInbox(true)}><ThemedText>{collapsed?'♧':'♧ Boîte de réception'}</ThemedText></Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="Search Studio features" onPress={() => setLauncher(true)} style={styles.search}><ThemedText>{collapsed?'⌕':'⌕ Rechercher · ⌘K'}</ThemedText><ThemedText>{collapsed?mentions||'':'Mentions · '+mentions}</ThemedText></Pressable>
      <ScrollView style={{flex:1}}>
        {groups.map(group => { const activeRoute=(route:string)=>{const base=`/studio/${slug}/${route}`;return currentPathname===base||currentPathname.startsWith(`${base}/`)};const groupActive=group.items.some(item=>activeRoute(item.route)) || (group.title==='Entrées'&&currentPathname.includes('/content/')); const closed=closedGroups.includes(group.title)&&!groupActive; return <View key={group.title}>
          <Pressable accessibilityRole="button" accessibilityLabel={group.a11yTitle ?? group.title} accessibilityState={{expanded:!closed}} aria-expanded={!closed} onPress={()=>setClosedGroups(v=>closed?v.filter(x=>x!==group.title):[...v,group.title])}><ThemedText style={styles.group}>{closed?'▸':'▾'} {collapsed?group.title.slice(0,2):group.title}</ThemedText></Pressable>
          {!closed&&group.title==='Entrées'&&entities.map(entity=><Link key={entity.uid} href={`/studio/${slug}/content/${entity.uid}` as never} asChild onPress={()=>{setOpen(false);setLauncher(false)}}><Pressable accessibilityRole="link" accessibilityLabel={entity.displayName||entity.uid} style={styles.link}><ThemedText>{collapsed?'▧':entity.displayName||entity.name||entity.uid}</ThemedText></Pressable></Link>)}
          {!closed&&group.title==='Entrées'&&views.map(view=><Pressable key={view.id} accessibilityRole="button" accessibilityLabel={view.name} style={styles.saved} onPress={()=>go(`views?craftView=${encodeURIComponent(view.id)}`)}><ThemedText>{collapsed?'▤':`▤ ${view.name}`}</ThemedText></Pressable>)}
          {!closed&&group.items.map((item,index)=>{const selected=activeRoute(item.route);return <Pressable key={`${item.route}-${index}`} accessibilityLabel={item.label} accessibilityRole="link" aria-current={selected?'page':undefined} style={StyleSheet.flatten([styles.link,selected&&styles.active])} onPress={()=>go(item.route)}><ThemedText>{collapsed?item.label.slice(0,2):item.label}</ThemedText></Pressable>})}
        </View>})}
      </ScrollView>
      <View style={styles.footer}><ThemedText accessibilityRole="header" accessibilityLabel="Queue Monitor" style={styles.group}>Queue Monitor · {tasks.length}</ThemedText>{tasks.slice(0,2).map(task=><ThemedText key={task.id}>{collapsed?'•':`${task.name} · ${task.status}`}</ThemedText>)}
      <Pressable accessibilityRole="button" accessibilityLabel="User menu" accessibilityState={{expanded:userMenuOpen}} aria-expanded={userMenuOpen} onPress={()=>setUserMenuOpen(v=>!v)}><ThemedText>{collapsed?'●':`◉ ${user}`}</ThemedText></Pressable>
      {userMenuOpen&&<View accessibilityRole="menu"><ThemedText>Thème</ThemedText>{(['System','Light','Dark'] as const).map(mode=><Pressable key={mode} accessibilityRole="menuitem" accessibilityState={{selected:themeMode===mode}} onPress={()=>chooseTheme(mode)}><ThemedText>{themeMode===mode?'● ':''}{mode}</ThemedText></Pressable>)}<Pressable accessibilityRole="menuitem" onPress={()=>{setUserMenuOpen(false);router.push(`/studio/${slug}/settings` as never)}}><ThemedText>Profil et réglages</ThemedText></Pressable><Pressable accessibilityRole="menuitem" onPress={()=>void cmsAuth.logout().then(()=>router.replace('/login' as never))}><ThemedText>Déconnexion</ThemedText></Pressable></View>}
      <Pressable accessibilityRole="button" accessibilityLabel="Toggle sidebar width" accessibilityState={{expanded:!collapsed}} aria-expanded={!collapsed} onPress={toggleRail}><ThemedText>{collapsed?'→':'← Réduire la navigation'}</ThemedText></Pressable>
      </View>
    </View>
    <NotificationInboxDrawer siteSlug={slug} visible={inbox} onClose={()=>setInbox(false)} />
    <CraftLauncher visible={launcher} slug={slug} onClose={() => setLauncher(false)} onSelect={go} />
  </View></ThemeOverrideContext.Provider>;
}
const styles = StyleSheet.create({
  viewport: { position:'fixed',top:0,bottom:0,left:0,width:'100%',height:'100vh',zIndex:50 } as any,
  rail: { position: 'absolute', zIndex: 5, left: 0, top: 0, bottom: 0, width: 240, padding: 16, backgroundColor: '#eef1f5', borderRightWidth: 1, borderColor: craftTokens.border },
  drawer: { top: 56 }, hidden: { display: 'none' }, hide: { display: 'none' }, menu: { position: 'absolute', zIndex: 7, top: 4, left: 8, minHeight: 40, justifyContent: 'center', paddingHorizontal: 10 },
  footer: { paddingTop: 8, gap: 5, borderTopWidth: 1, borderColor: craftTokens.border }, active: { backgroundColor: '#e5422b20', borderRadius: 5 },
  search: { padding: 10, borderWidth: 1, borderColor: craftTokens.border }, group: { fontWeight: '700', marginTop: 16 }, link: { paddingVertical: 8, paddingLeft: 8 }, saved: { paddingVertical: 7, paddingLeft: 20 },
});
