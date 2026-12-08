import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { listAdminTasks } from '@/cms/api/cms-task-runner-client';
import { ScreenShell } from '@/cms/studio/screen-shell';
import { ThemedText } from '@/components/themed-text';
import { useStudioSiteSlug } from '@/cms/studio/use-studio-site-slug';
import { useTheme } from '@/hooks/use-theme';
export default function Dashboard() {
 const slug=useStudioSiteSlug(), router=useRouter();
 const theme=useTheme(),{width}=useWindowDimensions();
 const [tasks,setTasks]=useState<{id:string;name:string;status:string}[]>([]);
 useEffect(()=>{let alive=true;void listAdminTasks(slug).then(r=>{if(alive)setTasks(r.items.slice(0,5))}).catch(()=>{});return()=>{alive=false}},[slug]);
 const links: [string,string][]=[['entities','Types de contenu'],['media','Médias'],['scheduler','Calendrier éditorial'],['utilities','Utilitaires']];
 return <ScreenShell title="Tableau de bord" headerRight={<Pressable accessibilityRole="link" style={StyleSheet.flatten([styles.pill,{backgroundColor:theme.accent}])} onPress={()=>router.push(`/studio/${slug}/entities` as never)}><ThemedText style={styles.pillText}>+ Ajouter un widget</ThemedText></Pressable>}>
  <View style={styles.grid}>{[[<><ThemedText type="subtitle">Entrées récentes</ThemedText><ThemedText style={{color:theme.textSecondary}}>Vos dernières modifications apparaîtront ici.</ThemedText></>],[<><ThemedText type="subtitle">Publication rapide</ThemedText><Pressable accessibilityRole="link" style={StyleSheet.flatten([styles.pill,{backgroundColor:theme.accent}])} onPress={()=>router.push(`/studio/${slug}/entities` as never)}><ThemedText style={styles.pillText}>+ Choisir un type et créer une entrée</ThemedText></Pressable></>],[<><ThemedText type="subtitle">File d’attente & santé</ThemedText>{tasks.length?tasks.map(task=><ThemedText key={task.id}>{task.name} · {task.status}</ThemedText>):<ThemedText style={{color:theme.textSecondary}}>Aucune tâche récente.</ThemedText>}<Pressable accessibilityRole="link" style={StyleSheet.flatten([styles.pill,{backgroundColor:theme.backgroundElement,borderColor:theme.border}])} onPress={()=>router.push(`/studio/${slug}/task-runner` as never)}><ThemedText>Ouvrir la file de tâches →</ThemedText></Pressable></>],[<><ThemedText type="subtitle">Mentions & liens rapides</ThemedText><View style={styles.links}>{links.map(([route,label])=><Pressable accessibilityRole="link" key={route} style={StyleSheet.flatten([styles.link,{backgroundColor:theme.backgroundElement,borderColor:theme.border}])} onPress={()=>router.push(`/studio/${slug}/${route}` as never)}><ThemedText>{label}</ThemedText></Pressable>)}</View></>]].map((content,index)=><View key={index} style={StyleSheet.flatten([styles.card,{width:width<760?'100%':'48%',backgroundColor:theme.backgroundElement,borderColor:theme.border}])}>{content}</View>)}</View>
 </ScreenShell>;
}
const styles=StyleSheet.create({grid:{flexDirection:'row',flexWrap:'wrap',justifyContent:'space-between',gap:12},card:{flexGrow:1,minWidth:280,borderWidth:1,borderRadius:12,padding:16,gap:12},pill:{alignSelf:'flex-start',minHeight:40,paddingHorizontal:14,borderWidth:1,borderColor:'transparent',borderRadius:20,justifyContent:'center'},pillText:{color:'#fff',fontWeight:'600'},links:{flexDirection:'row',flexWrap:'wrap',gap:8},link:{paddingHorizontal:12,paddingVertical:8,borderRadius:18,borderWidth:1}});
