import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { listAdminTasks } from '@/cms/api/cms-task-runner-client';
import { ScreenShell } from '@/cms/studio/screen-shell';
import { ThemedText } from '@/components/themed-text';
import { useStudioSiteSlug } from '@/cms/studio/use-studio-site-slug';
export default function Dashboard() {
 const slug=useStudioSiteSlug(), router=useRouter();
 const [tasks,setTasks]=useState<{id:string;name:string;status:string}[]>([]);
 useEffect(()=>{let alive=true;void listAdminTasks(slug).then(r=>{if(alive)setTasks(r.items.slice(0,5))}).catch(()=>{});return()=>{alive=false}},[slug]);
 const links=['entities','media','scheduler','utilities'];
 return <ScreenShell title="Tableau de bord" headerRight={<Pressable onPress={()=>router.push(`/studio/${slug}/entities` as never)}><ThemedText>+ Ajouter un widget</ThemedText></Pressable>}>
  <View style={{gap:16}}><ThemedText type="subtitle">Entrées récentes</ThemedText><ThemedText>Vos dernières modifications apparaîtront ici.</ThemedText>
  <ThemedText type="subtitle">Publication rapide</ThemedText><Pressable onPress={()=>router.push(`/studio/${slug}/content` as never)}><ThemedText>+ Créer une entrée</ThemedText></Pressable>
  <ThemedText type="subtitle">File d’attente & santé</ThemedText>{tasks.length?tasks.map(task=><ThemedText key={task.id}>{task.name} · {task.status}</ThemedText>):<ThemedText>Aucune tâche récente.</ThemedText>}<Pressable onPress={()=>router.push(`/studio/${slug}/task-runner` as never)}><ThemedText>Ouvrir la file de tâches →</ThemedText></Pressable>
  <ThemedText type="subtitle">Mentions & liens rapides</ThemedText>{links.map(link=><Pressable key={link} onPress={()=>router.push(`/studio/${slug}/${link}` as never)}><ThemedText>{link}</ThemedText></Pressable>)}</View>
 </ScreenShell>;
}
