import { Pressable, View, useWindowDimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { ScreenShell } from '@/cms/studio/screen-shell';
import { ThemedText } from '@/components/themed-text';
import { useStudioSiteSlug } from '@/cms/studio/use-studio-site-slug';
import { ProjectConfigSync } from '@/cms/studio/project-config-sync';
const utilities=[['Santé & Diagnostics','alerts'],['File d’attente & Tâches','task-runner'],['Journaux système','audit-logs'],['Staging & Redirections','redirects']];
export default function Utilities() { const slug=useStudioSiteSlug(), router=useRouter(),{width}=useWindowDimensions(); return <ScreenShell title="Utilitaires"><View style={{flexDirection:width<760?'column':'row',flexWrap:'wrap',gap:24}}><View style={{gap:12,flexGrow:1}}>{utilities.map(([name,route])=><Pressable accessibilityRole="link" accessibilityLabel={name} key={route} onPress={()=>router.push(`/studio/${slug}/${route}` as never)}><ThemedText>{name}</ThemedText></Pressable>)}</View><ThemedText>Outils de diagnostic et d’exploitation du site.</ThemedText></View><ProjectConfigSync siteSlug={slug}/></ScreenShell>; }
