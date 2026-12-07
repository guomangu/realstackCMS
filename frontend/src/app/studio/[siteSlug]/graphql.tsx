import { useCallback,useState } from 'react';
import { TextInput,View } from 'react-native';
import { ScreenShell } from '@/cms/studio/screen-shell';
import { useStudioSiteSlug } from '@/cms/studio/use-studio-site-slug';
import { useCmsQuery } from '@/cms/hooks/use-cms-query';
import { cmsHeadlessCollab } from '@/cms/api/cms-headless-collab-client';
import { StudioBtn } from '@/cms/studio/studio-btn';
import { craftTokens } from '@/constants/craft-tokens';
import { ThemedText } from '@/components/themed-text';
export default function GraphqlScreen(){
 const slug=useStudioSiteSlug();const [query,setQuery]=useState('{\n  __typename\n}');const [result,setResult]=useState('');const [name,setName]=useState('');
 const persisted=useCmsQuery(useCallback(()=>cmsHeadlessCollab.persisted(slug),[slug]),`graphql:${slug}`);
 const run=async()=>{try{setResult(JSON.stringify(await cmsHeadlessCollab.query(slug,query),null,2))}catch(e){setResult(String(e))}};
 const save=async()=>{try{await cmsHeadlessCollab.saveQuery(slug,{name:name.trim()||'Saved query',query});persisted.reload();setResult('Query saved')}catch(e){setResult(String(e))}};
 return <ScreenShell title="Headless GraphQL"><TextInput multiline value={query} onChangeText={setQuery} accessibilityLabel="GraphQL query" style={{backgroundColor:craftTokens.card,borderColor:craftTokens.border,borderWidth:1,padding:16,minHeight:180}}/><StudioBtn onPress={()=>void run()}><ThemedText>Run query</ThemedText></StudioBtn><TextInput accessibilityLabel="Persisted query name" value={name} onChangeText={setName} placeholder="Query name"/><StudioBtn onPress={()=>void save()}><ThemedText>Save persisted query</ThemedText></StudioBtn><View><ThemedText>Persisted queries</ThemedText>{(persisted.data?.items??[]).map(item=><StudioBtn key={item.id} onPress={()=>{setQuery(item.query);void cmsHeadlessCollab.query(slug,item.query).then(data=>setResult(JSON.stringify(data,null,2))).catch(e=>setResult(String(e)))}}><ThemedText>{item.name}</ThemedText></StudioBtn>)}</View><TextInput multiline editable={false} value={result} accessibilityLabel="JSON result" style={{backgroundColor:craftTokens.card,borderColor:craftTokens.border,borderWidth:1,padding:16,minHeight:160}}/></ScreenShell>;
}
