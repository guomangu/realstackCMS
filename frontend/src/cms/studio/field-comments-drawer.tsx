import { useEffect,useState } from 'react';
import { Pressable,TextInput,View } from 'react-native';
import { cmsHeadlessCollab } from '@/cms/api/cms-headless-collab-client';
import { ThemedText } from '@/components/themed-text';
type Comment={id:string;authorName:string;body:string;resolved:boolean};
export function FieldCommentsDrawer({siteSlug,documentId,field}:{siteSlug:string;documentId:string;field:string}){
 const [items,setItems]=useState<Comment[]>([]),[body,setBody]=useState(''),[open,setOpen]=useState(false);
 const load=()=>void cmsHeadlessCollab.comments(siteSlug,documentId,field).then(result=>setItems(result.items)).catch(()=>setItems([]));
 useEffect(load,[siteSlug,documentId,field]);
 const add=async()=>{if(!body.trim())return;await cmsHeadlessCollab.addComment(siteSlug,documentId,{fieldName:field,body,mentions:(body.match(/@[\w.-]+/g)??[]).map(name=>name.slice(1))});setBody('');load()};
 return <View><Pressable accessibilityRole="button" onPress={()=>setOpen(!open)}><ThemedText>Comments · {items.filter(item=>!item.resolved).length}</ThemedText></Pressable>{open&&<View>{items.map(item=><View key={item.id}><ThemedText>{item.authorName}: {item.body}</ThemedText><Pressable accessibilityRole="button" onPress={()=>void cmsHeadlessCollab.resolveComment(siteSlug,documentId,item.id).then(load)}><ThemedText>{item.resolved?'Resolved':'Resolve'}</ThemedText></Pressable></View>)}<TextInput accessibilityLabel={`Comment on ${field}`} placeholder="Comment · @mention" value={body} onChangeText={setBody}/><Pressable accessibilityRole="button" onPress={()=>void add()}><ThemedText>Add comment</ThemedText></Pressable></View>}</View>;
}
