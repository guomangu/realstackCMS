import { useCallback } from 'react';
import { View } from 'react-native';
import { cmsCommunity } from '@/cms/api/cms-community-client';
import { useCmsQuery } from '@/cms/hooks/use-cms-query';
import { ThemedText } from '@/components/themed-text';
type Forms = Awaited<ReturnType<typeof cmsCommunity.formsDirectory>>;
export function FormsDirectoryWidget({ siteSlug, title, limit }: { siteSlug: string; title?: string; limit?: number }) {
 const query=useCallback((_signal:AbortSignal)=>cmsCommunity.formsDirectory(siteSlug),[siteSlug]);
 const result=useCmsQuery(query,`forms-directory:${siteSlug}`),forms=(result.data as Forms|undefined)?.items??[];
 const visible=limit&&limit>0?forms.slice(0,limit):forms.slice(0,20);
 return <View testID="forms-directory-widget" style={{gap:8}}>{title?<ThemedText type="subtitle">{title}</ThemedText>:null}{visible.length?visible.map((form,index)=><View key={form.uid??`${form.name}-${index}`} style={{gap:3}}><ThemedText type="smallBold">{form.name}</ThemedText>{form.description?<ThemedText>{form.description}</ThemedText>:null}<ThemedText>{form.fieldCount} champ(s){form.stepsCount&&form.stepsCount>0?` · ${form.stepsCount} étape(s)`:''}</ThemedText></View>):<ThemedText>Aucun formulaire publié.</ThemedText>}</View>;
}
