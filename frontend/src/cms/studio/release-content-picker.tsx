import { useCallback, useState } from 'react';
import { StudioBtn } from '@/cms/studio/studio-btn';
import { View } from 'react-native';
import { cmsAdmin } from '../api/cms-admin-client';
import { cmsContent } from '../api/cms-content-client';
import { useCmsQuery } from '@/cms/hooks/use-cms-query';
import { ChoiceRow } from './choice-row';
import { ThemedText } from '@/components/themed-text';
export function ReleaseContentPicker({ siteSlug, releaseId, onAdd }: { siteSlug: string; releaseId: string; onAdd: (body: Record<string, unknown>) => void }) {
  const [entityUid, setEntityUid] = useState(''); const [action, setAction] = useState('publish'); const [mode, setMode] = useState('require_all_ready'); const [kind,setKind]=useState('Entrées');
  const entities = useCmsQuery(useCallback((signal: AbortSignal) => cmsAdmin.listEntityTypes(siteSlug, signal), [siteSlug]), `release-entities:${siteSlug}`);
  const pages=useCmsQuery(useCallback((signal:AbortSignal)=>cmsAdmin.listPages(siteSlug,signal),[siteSlug]),`release-pages:${siteSlug}`);
  const uid = entityUid || entities.data?.items[0]?.uid || '';
  const docs = useCmsQuery(useCallback((signal: AbortSignal) => uid ? cmsContent.list(siteSlug, uid, { status: 'all', limit: 50 }, signal) : Promise.resolve({ items: [], total: 0, limit: 50, offset: 0 }), [siteSlug, uid]), `release-docs:${siteSlug}:${uid}`);
  return <View style={{ gap: 8 }}><ChoiceRow options={['Entrées','Pages']} selected={kind} onSelect={setKind}/>{kind==='Entrées'?<><ChoiceRow options={(entities.data?.items ?? []).map((entity) => entity.uid)} selected={uid} onSelect={setEntityUid} /><ChoiceRow options={['publish', 'unpublish']} selected={action} onSelect={setAction} /><ChoiceRow options={['require_all_ready', 'publish_ready_only']} selected={mode} onSelect={setMode} />{(docs.data?.items ?? []).map((doc) => <StudioBtn key={doc.id} onPress={() => onAdd({ docRowId: doc.id, entityUid: uid, action, mode })}><ThemedText>+ {doc.slug ?? doc.id.slice(0, 8)} · {action}</ThemedText></StudioBtn>)}</>:pages.data?.items.map(raw=>{const page=raw as {id?:string;uid?:string;title?:string;name?:string};const id=page.id??page.uid;if(!id)return null;return <StudioBtn key={id} onPress={()=>onAdd({pageId:id,action:'publish'})}><ThemedText>+ {page.title??page.name??id} · publier</ThemedText></StudioBtn>})}
  </View>;
}
