import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { cmsAdmin } from '@/cms/api/cms-admin-client';
import { ThemedText } from '@/components/themed-text';
export function CraftSiteSwitcher({ slug }: { slug: string }) {
 const router=useRouter(), [sites,setSites]=useState<{slug:string;name:string}[]>([]), [open,setOpen]=useState(false);
 useEffect(()=>{let alive=true; void cmsAdmin.listSites().then(r=>{if(alive)setSites(r.items)}).catch(()=>{});return()=>{alive=false}},[]);
 const current=sites.find(s=>s.slug===slug);
 return <View><Pressable accessibilityRole="button" accessibilityLabel="Changer de site" accessibilityState={{expanded:open}} onPress={()=>setOpen(!open)}><ThemedText>{current?.name??slug} ▾</ThemedText></Pressable>{open&&sites.map(site=><Pressable accessibilityRole="button" accessibilityLabel={`Ouvrir le site ${site.name}`} key={site.slug} onPress={()=>{setOpen(false);router.replace(`/studio/${site.slug}/dashboard` as never)}}><ThemedText>{site.name}</ThemedText></Pressable>)}</View>;
}
