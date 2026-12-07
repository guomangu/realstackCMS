import { useCallback,useState } from 'react';
import { View,TextInput,Switch } from 'react-native';
import { ScreenShell } from '@/cms/studio/screen-shell';
import { StudioBtn } from '@/cms/studio/studio-btn';
import { ThemedText } from '@/components/themed-text';
import { useStudioSiteSlug } from '@/cms/studio/use-studio-site-slug';
import { useCmsQuery } from '@/cms/hooks/use-cms-query';
import { cmsApiMapper,type MapperConfig } from '@/cms/api/cms-api-mapper-client';
export default function ApiMapper(){
 const slug=useStudioSiteSlug(); const query=useCmsQuery(useCallback(()=>cmsApiMapper.get(slug),[slug]),`mapper:${slug}`);
 const [config,setConfig]=useState<MapperConfig>({source:'',entityUid:'',fields:{},autoCreate:false,nonDestructiveUpsert:true}); const [result,setResult]=useState('');const [mappingId,setMappingId]=useState('');
 const update=(patch:Partial<MapperConfig>)=>setConfig(v=>({...v,...patch}));
 return <ScreenShell title="API mapper">
  <ThemedText>JSON source tree</ThemedText><TextInput accessibilityLabel="Source URL" value={config.source} onChangeText={source=>update({source})} placeholder="Endpoint JSON" />
  <ThemedText>{JSON.stringify(query.data?.items??[],null,2)}</ThemedText>
  <TextInput accessibilityLabel="Entity" value={config.entityUid} onChangeText={entityUid=>update({entityUid})} placeholder="Entity UID" />
  <TextInput accessibilityLabel="Field mapping" onChangeText={v=>{try{update({fields:JSON.parse(v)})}catch{}}} placeholder="{ source: target }" />
  <View><ThemedText>Auto-create missing</ThemedText><Switch value={config.autoCreate} onValueChange={autoCreate=>update({autoCreate})}/></View>
  <View><ThemedText>Non-destructive upsert</ThemedText><Switch value={config.nonDestructiveUpsert} onValueChange={nonDestructiveUpsert=>update({nonDestructiveUpsert})}/></View>
  <StudioBtn onPress={async()=>{const saved=await cmsApiMapper.save(slug,config);setMappingId(saved.id);setResult(JSON.stringify(saved))}}><ThemedText>Save mapping</ThemedText></StudioBtn>
  <StudioBtn onPress={async()=>setResult(JSON.stringify(await cmsApiMapper.inspect(slug,config.source)))}><ThemedText>Inspect JSON</ThemedText></StudioBtn>
  <StudioBtn onPress={async()=>{if(mappingId)setResult(JSON.stringify(await cmsApiMapper.preview(slug,mappingId,{})) )}}><ThemedText>Dry run preview</ThemedText></StudioBtn>
  <StudioBtn onPress={async()=>{if(mappingId)setResult(JSON.stringify(await cmsApiMapper.sync(slug,mappingId,[])))}}><ThemedText>Sync</ThemedText></StudioBtn><ThemedText>{result}</ThemedText>
 </ScreenShell>;
}
