import { useCallback,useState } from 'react';
import { View } from 'react-native';
import { ScreenShell } from '@/cms/studio/screen-shell';
import { StudioBtn } from '@/cms/studio/studio-btn';
import { ThemedText } from '@/components/themed-text';
import { useStudioSiteSlug } from '@/cms/studio/use-studio-site-slug';
import { useCmsQuery } from '@/cms/hooks/use-cms-query';
import { cmsVisualFlows,type FlowNode } from '@/cms/api/cms-visual-flows-client';
const kinds:FlowNode['type'][]=['trigger','http_request','transform','condition','write_entity'];
const labels:Record<FlowNode['type'],string>={trigger:'Déclencheur',http_request:'Requête HTTP',transform:'Transformation',condition:'Condition',write_entity:'Écriture de contenu'};
export default function Flows(){
 const slug=useStudioSiteSlug();const q=useCmsQuery(useCallback(()=>cmsVisualFlows.list(slug),[slug]),`visual-flows:${slug}`);
 const [nodes,setNodes]=useState<FlowNode[]>([]);const [feedback,setFeedback]=useState('');
 const [trace,setTrace]=useState<unknown>(null);
 const add=(type:FlowNode['type'])=>setNodes(v=>[...v,{id:`${Date.now()}`,type,label:type}]);
 return <ScreenShell title="Flux visuels"><ThemedText>Déclencheur du cycle de vie</ThemedText>
  <View>{['pre-save','post-save','publish','delete'].map((h,i)=><StudioBtn key={h} onPress={()=>setFeedback(`Déclencheur : ${['avant enregistrement','après enregistrement','publication','suppression'][i]}`)}><ThemedText>{['Avant enregistrement','Après enregistrement','Publication','Suppression'][i]}</ThemedText></StudioBtn>)}</View>
  <View>{kinds.map(k=><StudioBtn key={k} onPress={()=>add(k)}><ThemedText>+ {labels[k]}</ThemedText></StudioBtn>)}</View>
  {nodes.map((node,i)=><ThemedText key={node.id}>{i+1} → {labels[node.type]}</ThemedText>)}
  <StudioBtn onPress={async()=>{await cmsVisualFlows.save(slug,{name:'Nouveau flux',trigger:'manual',nodes});setFeedback('Flux enregistré')}}><ThemedText>Enregistrer le flux</ThemedText></StudioBtn>
  <StudioBtn onPress={async()=>{const flow=q.data?.items?.[0];if(flow)try{setTrace(await cmsVisualFlows.run(slug,flow.id,{}));setFeedback('Flux exécuté');}catch(e){setFeedback(e instanceof Error?e.message:'Échec de l’exécution');}}}><ThemedText>Exécuter le flux</ThemedText></StudioBtn>
  <StudioBtn onPress={async()=>{const flow=q.data?.items?.[0];if(!flow){setFeedback('Enregistrez un flux avant de le tester.');return;}try{const result=await cmsVisualFlows.dryRun(slug,flow.id,{});setTrace(result);setFeedback('Simulation terminée');}catch(e){setFeedback(e instanceof Error?e.message:'Échec de la simulation');}}}><ThemedText>Tester en simulation</ThemedText></StudioBtn>
  {trace!==null?<View><ThemedText>Trace des nœuds</ThemedText>{(q.data?.items?.[0]?.nodes??nodes).map((node,index)=><ThemedText key={node.id}>{index+1}. {labels[node.type]} · {node.label}</ThemedText>)}<ThemedText>{JSON.stringify(trace)}</ThemedText></View>:null}
  <ThemedText accessibilityLabel="Run history">Historique des exécutions</ThemedText>{(q.data?.runs??[]).map((run,i)=><ThemedText key={i}>{JSON.stringify(run)}</ThemedText>)}<ThemedText>{feedback}</ThemedText>
 </ScreenShell>;
}
