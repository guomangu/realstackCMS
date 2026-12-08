import { useEffect, useSyncExternalStore, type ReactNode } from 'react';
import { ThemeOverrideContext } from '@/hooks/theme-override-context';
import { craftTokens } from '@/constants/craft-tokens';
import { Platform, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/** Enveloppe d'écran Studio : fond `neutral100`, en-tête façon HeaderLayout, contenu centré. */
export function ScreenShell({ title, headTitle, headerRight, breadcrumb, children }: { title: string; headTitle?: string; headerRight?: ReactNode; breadcrumb?: ReactNode; children: ReactNode }) {
  const theme = useTheme();
  const mode=useSyncExternalStore(
    callback=>{if(typeof window==='undefined')return()=>{};window.addEventListener('craft-theme-mode',callback);return()=>window.removeEventListener('craft-theme-mode',callback)},
    ()=>typeof window==='undefined'?'system':localStorage.getItem('craft-theme-mode')??'system',
    ()=>'system',
  );
  const colors=mode==='dark'?craftTokens.dark:mode==='light'?{canvas:craftTokens.canvas,card:craftTokens.card,border:craftTokens.border,text:craftTokens.text,muted:craftTokens.muted,accent:craftTokens.accent}:null;
  useEffect(()=>{if(typeof document!=='undefined')document.title=headTitle??`${title} — RealStackCMS`},[headTitle,title]);
  const {width}=useWindowDimensions();
  const insets = useSafeAreaInsets();
  return (
    <ThemeOverrideContext.Provider value={colors?{background:colors.canvas,backgroundElement:colors.card,surface:colors.card,border:colors.border,text:colors.text,textSecondary:colors.muted,accent:colors.accent}:null}><View style={{flex:1}}><ScrollView
      style={[styles.screen, { backgroundColor: colors?.canvas??theme.background }]}
      contentContainerStyle={[
        styles.container,
        { paddingTop: Platform.OS === 'web' ? (width < 760 ? 56 : 32) : insets.top + Spacing.five + Spacing.three, paddingBottom: insets.bottom + BottomTabInset + Spacing.four },
      ]}>
      <View role={'main' as never} id="studio-main" tabIndex={-1} accessibilityLabel="Contenu principal" style={styles.inner}>
        <Pressable accessibilityRole="link" onPress={()=>document.getElementById('studio-main')?.focus()} style={styles.skip}><ThemedText>Aller au contenu principal</ThemedText></Pressable>
        <View accessibilityLiveRegion="polite" accessibilityLabel="Mises à jour du panneau" style={styles.live}><ThemedText>{title}</ThemedText></View>
        {breadcrumb ? <View>{breadcrumb}</View> : null}
        <View style={styles.header}>
          <ThemedText accessibilityRole="header" aria-level={1} type="subtitle" style={[styles.heading, { color: theme.text }]}>{title}</ThemedText>
          {headerRight}
        </View>
        <Pressable accessibilityRole="link" onPress={() => { if (typeof window !== 'undefined') window.location.assign('/studio'); }}><ThemedText style={{ color: theme.accent }}>← Hub Studio</ThemedText></Pressable>
        <View>{children}</View>
      </View>
    </ScrollView></View></ThemeOverrideContext.Provider>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  live: { position:'absolute',width:1,height:1,opacity:0 },
  skip: { position:'absolute',top:4,left:4,zIndex:20,padding:8,backgroundColor:'#fff' },
  container: { alignItems: 'center', paddingHorizontal: Spacing.four },
  inner: { width: '100%', maxWidth: MaxContentWidth, gap: Spacing.three },
  heading: { fontSize: 28, lineHeight: 36, fontWeight: '600' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: Spacing.two },
});
