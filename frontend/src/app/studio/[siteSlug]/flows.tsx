import { useCallback,useState } from 'react';
import { View } from 'react-native';
import { ScreenShell } from '@/cms/studio/screen-shell';
import { StudioBtn } from '@/cms/studio/studio-btn';
import { ThemedText } from '@/components/themed-text';
import { useStudioSiteSlug } from '@/cms/studio/use-studio-site-slug';
import { useCmsQuery } from '@/cms/hooks/use-cms-query';
import { cmsVisualFlows,type FlowNode } from '@/cms/api/cms-visual-flows-client';
const kinds:FlowNode['type'][]=['trigger','http_request','transform','condition','write_entity'];
export default function Flows(){
 const slug=useStudioSiteSlug();const q=useCmsQuery(useCallback(()=>cmsVisualFlows.list(slug),[slug]),`visual-flows:${slug}`);
 const [nodes,setNodes]=useState<FlowNode[]>([]);const [feedback,setFeedback]=useState('');
 const [trace,setTrace]=useState<unknown>(null);
 const add=(type:FlowNode['type'])=>setNodes(v=>[...v,{id:`${Date.now()}`,type,label:type}]);
 return <ScreenShell title="Visual flows"><ThemedText>Lifecycle hook</ThemedText>
  <View>{['pre-save','post-save','publish','delete'].map(h=><StudioBtn key={h} onPress={()=>setFeedback(`Hook: ${h}`)}><ThemedText>{h}</ThemedText></StudioBtn>)}</View>
  <View>{kinds.map(k=><StudioBtn key={k} onPress={()=>add(k)}><ThemedText>+ {k}</ThemedText></StudioBtn>)}</View>
  {nodes.map((node,i)=><ThemedText key={node.id}>{i+1} → {node.type}</ThemedText>)}
  <StudioBtn onPress={async()=>{await cmsVisualFlows.save(slug,{name:'Untitled',trigger:'manual',nodes});setFeedback('Flow saved')}}><ThemedText>Save flow</ThemedText></StudioBtn>
  <StudioBtn onPress={async()=>{const flow=q.data?.items?.[0];if(!flow){setFeedback('Save a flow before testing.');return;}try{const result=await cmsVisualFlows.dryRun(slug,flow.id,{});setTrace(result);setFeedback('Dry-run completed');}catch(e){setFeedback(e instanceof Error?e.message:'Dry-run failed');}}}><ThemedText>Dry-Run Test</ThemedText></StudioBtn>
  {trace!==null?<View><ThemedText>Node trace</ThemedText>{(q.data?.items?.[0]?.nodes??nodes).map((node,index)=><ThemedText key={node.id}>{index+1}. {node.type} · {node.label}</ThemedText>)}<ThemedText>{JSON.stringify(trace)}</ThemedText></View>:null}
  <ThemedText>Run history</ThemedText>{(q.data?.runs??[]).map((run,i)=><ThemedText key={i}>{JSON.stringify(run)}</ThemedText>)}<ThemedText>{feedback}</ThemedText>
 </ScreenShell>;
}
