import { useCallback, useEffect, useState } from 'react';
import { StudioBtn } from '@/cms/studio/studio-btn';
import { View } from 'react-native';
import { cmsContent } from '../api/cms-content-client';
import { cmsAdmin } from '../api/cms-admin-client';
import { cmsWorkflows } from '../api/cms-workflows-client';
import type { CmsComponent, CmsDocument, CmsField } from '../types';
import { DocFieldInput } from './doc-field-input';
import { FormField } from './form-field';
import { confirmDiscardChanges, useUnsavedGuard } from './use-unsaved-guard';
import { useCmsQuery } from '@/cms/hooks/use-cms-query';
import { ThemedText } from '@/components/themed-text';
import { ContextualFlowButtons } from './contextual-flow-buttons';
import { DraftsRevisionsBar } from './drafts-revisions-bar';import { PresenceIndicator } from './presence-indicator';import { cmsCraft } from '../api/cms-craft-client';
import { MatrixFieldEditor } from './matrix-field-editor';import { FieldConditionBuilder } from './field-condition-builder';
import { FieldCommentsDrawer } from './field-comments-drawer';
export function DocEditForm({ siteSlug, entityUid, doc, fields, onSaved, onClose }: { siteSlug: string; entityUid: string; doc: CmsDocument; fields: CmsField[]; onSaved: () => void; onClose: () => void }) {
  const [values, setValues] = useState<Record<string, unknown>>(() => ({ ...doc.data })); const [busy, setBusy] = useState(false); const [message, setMessage] = useState(''); const [assignee, setAssignee] = useState('');
  const workflows = useCmsQuery(useCallback((signal: AbortSignal) => cmsWorkflows.list(siteSlug, signal), [siteSlug]), `workflows:${siteSlug}`);
  const releases = useCmsQuery(useCallback((signal: AbortSignal) => cmsAdmin.listReleases(siteSlug, signal), [siteSlug]), `releases:${siteSlug}`);
  const components = useCmsQuery(useCallback((signal: AbortSignal) => cmsAdmin.listComponents(siteSlug, signal), [siteSlug]), `components:${siteSlug}`);
  const dirty = JSON.stringify(values) !== JSON.stringify(doc.data); useUnsavedGuard(dirty);
  const update = (name: string, value: unknown) => setValues((current) => ({ ...current, [name]: value }));
  useEffect(()=>{if(!dirty)return;const timer=setTimeout(()=>{void cmsCraft.draft(siteSlug,doc.id,{name:'Autosave',content:values,isAutosave:true}).catch(()=>undefined)},700);return()=>clearTimeout(timer)},[dirty,siteSlug,doc.id,values]);
  const save = async () => { setBusy(true); try { await cmsContent.update(siteSlug, entityUid, doc.id, { data: values }); setMessage('Brouillon enregistré.'); onSaved(); } catch { setMessage('Enregistrement impossible.'); } finally { setBusy(false); } };
  const action = async (label: string, run: () => Promise<unknown>) => { setBusy(true); try { await run(); setMessage(label); onSaved(); } catch { setMessage(`${label} impossible.`); } finally { setBusy(false); } };
  const slugField = fields.find((field) => field.fieldType === 'slug');
  const generate = async () => { try { const source = String(values[fields.find((field) => field.fieldType === 'string')?.name ?? ''] ?? ''); const result = await cmsAdmin.generateSlug(siteSlug, entityUid, source); if (slugField) update(slugField.name, result.slug); setMessage('Slug généré.'); } catch { setMessage('Génération du slug impossible.'); } };
  return <View style={{ gap: 10 }}><PresenceIndicator/><DraftsRevisionsBar onDraft={(name,note)=>void cmsCraft.draft(siteSlug,doc.id,{name,notes:note,content:values,isAutosave:false})} onRevisions={()=>void cmsCraft.revisions(siteSlug,doc.id)}/><ContextualFlowButtons siteSlug={siteSlug} document={{...doc,data:values}}/><ThemedText type="smallBold">{doc.status === 'published' ? 'Publié' : doc.status === 'modified' ? 'Modifié' : 'Brouillon'} · {doc.slug ?? doc.id}</ThemedText>
    {fields.map((field) => <View key={field.name}><DocFieldInput siteSlug={siteSlug} field={field} components={components.data?.items as CmsComponent[] ?? []} value={values[field.name]} onChange={(value) => update(field.name, value)} /><FieldCommentsDrawer siteSlug={siteSlug} documentId={doc.id} field={field.name}/>{field.fieldType==='matrix'?<MatrixFieldEditor value={values[field.name]} onChange={value=>update(field.name,value)}/>:null}<FieldConditionBuilder onChange={rule=>{if(rule.field)update('_conditions',{...((values._conditions as object)||{}),[rule.field]:rule.value})}}/>{field.fieldType === 'slug' ? <StudioBtn onPress={() => void generate()}><ThemedText>Générer le slug</ThemedText></StudioBtn> : null}</View>)}
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}><StudioBtn disabled={busy} onPress={() => void save()}><ThemedText>Enregistrer brouillon</ThemedText></StudioBtn><StudioBtn disabled={busy} onPress={() => void action('Publié.', () => cmsContent.publish(siteSlug, entityUid, doc.id))}><ThemedText>Publier</ThemedText></StudioBtn><StudioBtn onPress={() => void action('Dépublié.', () => cmsContent.unpublish(siteSlug, entityUid, doc.id))}><ThemedText>Dépublier</ThemedText></StudioBtn><StudioBtn onPress={() => void action('Brouillon annulé.', () => cmsContent.discardDraft(siteSlug, entityUid, doc.id))}><ThemedText>Annuler brouillon</ThemedText></StudioBtn><StudioBtn onPress={() => void action('Copie créée.', () => cmsContent.clone(siteSlug, entityUid, doc.id))}><ThemedText>Dupliquer</ThemedText></StudioBtn><StudioBtn onPress={() => { if (!dirty || confirmDiscardChanges()) onClose(); }}><ThemedText>Fermer</ThemedText></StudioBtn></View>
    {workflows.data?.items.length ? <FormField label="Responsable" value={assignee} onChangeText={setAssignee} placeholder="Identifiant du membre" /> : null}
    {workflows.data?.items.flatMap((workflow) => workflow.stages.map((stage) => <StudioBtn key={stage.id} onPress={() => void action(`Étape : ${stage.name}`, () => cmsWorkflows.setStage(siteSlug, { documentId: doc.id, stageId: stage.id, assigneeId: assignee || undefined }))}><ThemedText>Étape : {stage.name}</ThemedText></StudioBtn>))}
    {(releases.data?.items ?? []).map((release) => <StudioBtn key={release.id} onPress={() => void action('Ajouté à la release.', () => cmsAdmin.addReleaseItem(siteSlug, release.id, { docRowId: doc.id, entityUid }))}><ThemedText>Ajouter à {release.name}</ThemedText></StudioBtn>)}
    {message ? <ThemedText accessibilityRole={message.includes('impossible') ? 'alert' : undefined}>{message}</ThemedText> : null}
  </View>;
}
