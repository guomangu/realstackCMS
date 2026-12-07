import { useCallback, useState } from 'react';
import { View } from 'react-native';
import { FormField } from '@/cms/studio/form-field';
import { StudioBtn } from '@/cms/studio/studio-btn';
import { ThemedText } from '@/components/themed-text';
import { useCmsQuery } from '@/cms/hooks/use-cms-query';
import { cmsForms, type FormDef, type FormFieldDef } from '@/cms/api/cms-forms-client';
import { cmsAdmin } from '@/cms/api/cms-admin-client';
import { FormFieldEditor } from './form-field-editor';
import { FormMappingEditor } from './form-mapping-editor';
import { FormSecurityEditor } from './form-security-editor';
import { FormSubmissionsPanel } from './form-submissions-panel';
type Entity = { uid: string; displayName: string; fields: { name: string; label?: string }[] };
export function FormBuilder({ siteSlug }: { siteSlug: string }) {
  const forms = useCmsQuery(useCallback((signal: AbortSignal) => cmsForms.list(siteSlug, signal), [siteSlug]), `forms-builder:${siteSlug}`);
  const entitiesQuery = useCmsQuery(useCallback((signal: AbortSignal) => cmsAdmin.listEntityTypes(siteSlug, signal), [siteSlug]), `forms-entities:${siteSlug}`);
  const [active, setActive] = useState<FormDef | null>(null), [name, setName] = useState(''), [uid, setUid] = useState(''), [step, setStep] = useState(0), [error, setError] = useState('');
  const patch = (value: Partial<FormDef>) => active && setActive({ ...active, ...value });
  const create = async () => { try { const form = await cmsForms.create(siteSlug, { name, uid, fields: [], steps: [{ id:'step-1', label:'Étape 1', fields:[] }], status:'draft' }); setActive(form); forms.reload(); } catch(e) { setError(e instanceof Error ? e.message : 'Création impossible.'); } };
  const save = async () => { if (!active) return; try { const saved = await cmsForms.update(siteSlug, active.uid, active); setActive(saved); forms.reload(); setError('Formulaire enregistré.'); } catch(e) { setError(e instanceof Error ? e.message : 'Enregistrement impossible.'); } };
  const duplicate = async () => { if (!active) return; try { setActive(await cmsForms.duplicate(siteSlug, active.uid, { name: `${active.name} (copie)` })); forms.reload(); } catch(e) { setError(e instanceof Error ? e.message : 'Duplication impossible.'); } };
  const remove = async () => { if (!active) return; try { await cmsForms.remove(siteSlug, active.uid); setActive(null); forms.reload(); } catch(e) { setError(e instanceof Error ? e.message : 'Suppression impossible.'); } };
  const steps = active?.steps ?? [{ id:'step-1', label:'Étape 1', fields:[] }];
  const stepLabel = (item: (typeof steps)[number], index: number) => (item as { title?: string }).title || item.label || item.id || `Étape ${index + 1}`;
  const updateFields = (fields: FormFieldDef[]) => { if (!active) return; const mapped = fields.map(field => ({ ...field, stepId: field.stepId ?? steps[step]?.id })); patch({ fields: mapped, steps: steps.map(item => ({ ...item, fields: mapped.filter(field => field.stepId === item.id).map(field => field.name) })) }); };
  const entities = (entitiesQuery.data?.items ?? []) as Entity[];
  return <View style={{ gap: 10 }}><ThemedText type="subtitle">Formulaires</ThemedText><View style={{ flexDirection:'row',flexWrap:'wrap' }}>{(forms.data?.items??[]).map(form=><StudioBtn key={form.uid} onPress={()=>{setActive(form);setStep(0);}}><ThemedText>{form.name} • {form.status}</ThemedText></StudioBtn>)}</View>
    <ThemedText type="smallBold">Nouveau formulaire</ThemedText><FormField label="Nom" value={name} onChangeText={setName}/><FormField label="Identifiant UID" value={uid} onChangeText={setUid}/><StudioBtn onPress={()=>void create()}><ThemedText>Nouveau formulaire</ThemedText></StudioBtn>
    {active?<><ThemedText type="smallBold">{active.name} — {active.uid}</ThemedText><View style={{flexDirection:'row',flexWrap:'wrap'}}><StudioBtn onPress={()=>void save()}><ThemedText>Enregistrer</ThemedText></StudioBtn><StudioBtn onPress={()=>void duplicate()}><ThemedText>Dupliquer</ThemedText></StudioBtn><StudioBtn variant="danger" onPress={()=>void remove()}><ThemedText>Supprimer</ThemedText></StudioBtn><StudioBtn onPress={()=>patch({status:active.status==='published'?'draft':'published'})}><ThemedText>{active.status==='published'?'Publié':'Brouillon'}</ThemedText></StudioBtn></View>
      <View style={{ flexDirection:'row', flexWrap:'wrap' }}>{steps.map((item,index)=><StudioBtn key={item.id || index} accessibilityLabel={stepLabel(item,index)} onPress={()=>setStep(index)}><ThemedText>{step===index?'✓ ':''}{stepLabel(item,index)}</ThemedText></StudioBtn>)}<StudioBtn onPress={()=>patch({steps:[...steps,{id:`step-${steps.length+1}`,label:`Étape ${steps.length+1}`,fields:[]}]})}><ThemedText>+ Étape</ThemedText></StudioBtn></View>
      <FormSecurityEditor form={active} onChange={patch}/><FormFieldEditor fields={active.fields??[]} onChange={updateFields}/><FormMappingEditor fields={active.fields??[]} entities={entities} value={active.contentMapping} onChange={contentMapping=>patch({contentMapping})}/><FormSubmissionsPanel siteSlug={siteSlug} formUid={active.uid}/>
    </>:null}{error?<ThemedText>{error}</ThemedText>:null}</View>;
}
