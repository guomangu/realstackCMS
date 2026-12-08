import { useCallback } from 'react';
import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ScreenShell } from '@/cms/studio/screen-shell';
import { useStudioSiteSlug } from '@/cms/studio/use-studio-site-slug';
import { useCmsQuery } from '@/cms/hooks/use-cms-query';
import { cmsAdmin } from '@/cms/api/cms-admin-client';
import { GlassSurface } from '@/components/glass-surface';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';

export default function EntriesScreen() {
  const slug=useStudioSiteSlug(),router=useRouter(),theme=useTheme();
  const query=useCmsQuery(useCallback((signal:AbortSignal)=>cmsAdmin.listEntityTypes(slug,signal),[slug]),`admin:${slug}:entries`);
  return <ScreenShell title="Entrées"><View style={{width:'100%',gap:12}}>
    <ThemedText style={{color:theme.textSecondary}}>Choisissez une source pour parcourir et gérer ses entrées.</ThemedText>
    {query.loading?<ThemedText>Chargement des sources…</ThemedText>:null}
    {query.error?<ThemedText accessibilityRole="alert">{query.error}</ThemedText>:null}
    {(query.data?.items??[]).map(entity=><Pressable accessibilityRole="link" key={entity.uid} onPress={()=>router.push(`/studio/${slug}/content/${entity.uid}` as never)}><GlassSurface style={{padding:16,borderWidth:1,borderColor:theme.border,borderRadius:12}}><ThemedText type="smallBold">{entity.displayName}</ThemedText><ThemedText style={{color:theme.textSecondary}}>{entity.kind==='single'?'Fiche unique':'Collection'} · {entity.fields.length} champs</ThemedText></GlassSurface></Pressable>)}
    {query.data?.items.length===0?<ThemedText>Aucune source de contenu. Créez un type de contenu pour commencer.</ThemedText>:null}
    <Pressable accessibilityRole="link" onPress={()=>router.push(`/studio/${slug}/entities` as never)}><ThemedText style={{color:theme.accent}}>Gérer les types de contenu →</ThemedText></Pressable>
  </View></ScreenShell>;
}
