import { useCallback, useEffect, useRef, useState } from 'react';
import { StudioBtn } from '@/cms/studio/studio-btn';
import { Platform, View, Pressable, useWindowDimensions } from 'react-native';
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
import { EntryDetailsPane } from './entry-details-pane';
import { SplitSaveButton } from './split-save-button';
import { LivePreviewSplitPane } from './live-preview-split-pane';
import { CompareRevisionsModal } from './compare-revisions-modal';
import { ConditionBuilder } from './condition-builder';
import { cmsAuthoringPro } from '../api/cms-authoring-pro-client';
import { docEditFieldTab, docEditTabs } from './doc-edit-field-tabs';
export function DocEditForm({ siteSlug, entityUid, doc, fields, onSaved, onClose, focusField }: { siteSlug: string; entityUid: string; doc: CmsDocument; fields: CmsField[]; onSaved: () => void; onClose: () => void; focusField?: string }) {
  const [values, setValues] = useState<Record<string, unknown>>(() => initialDocumentValues(doc, fields)); const [savedValues, setSavedValues] = useState<Record<string, unknown>>(() => initialDocumentValues(doc, fields)); const [busy, setBusy] = useState(false); const [message, setMessage] = useState(''); const [assignee, setAssignee] = useState('');
  const autosaveRevision = useRef(0); const [autosaveStatus, setAutosaveStatus] = useState<'idle' | 'pending' | 'saving' | 'saved' | 'error'>('idle');
  const [status,setStatus]=useState(doc.status);const [compare,setCompare]=useState(false);const {width}=useWindowDimensions();const [contentTab,setContentTab]=useState('Contenu');const [fieldWidth,setFieldWidth]=useState(100);
  const workflows = useCmsQuery(useCallback((signal: AbortSignal) => cmsWorkflows.list(siteSlug, signal), [siteSlug]), `workflows:${siteSlug}`);
  useEffect(()=>{if(!focusField||Platform.OS!=='web'||typeof document==='undefined')return;const el=Array.from(document.querySelectorAll<HTMLElement>('[data-craft-field]')).find(node=>node.dataset.craftField===focusField);el?.scrollIntoView({block:'center',behavior:'smooth'});el?.querySelector<HTMLElement>('input,textarea,button,[tabindex]')?.focus()},[focusField]);
  const releases = useCmsQuery(useCallback((signal: AbortSignal) => cmsAdmin.listReleases(siteSlug, signal), [siteSlug]), `releases:${siteSlug}`);
  const components = useCmsQuery(useCallback((signal: AbortSignal) => cmsAdmin.listComponents(siteSlug, signal), [siteSlug]), `components:${siteSlug}`);
  const dirty = JSON.stringify(values) !== JSON.stringify(savedValues); useUnsavedGuard(dirty);
  const update = (name: string, value: unknown) => { autosaveRevision.current += 1; setAutosaveStatus('pending'); setValues((current) => ({ ...current, [name]: value })); };
  useEffect(() => {
    if (!dirty) return;
    const revision = autosaveRevision.current;
    const timer = setTimeout(() => {
      if (revision !== autosaveRevision.current) return;
      setAutosaveStatus('saving');
      void cmsCraft.draft(siteSlug, doc.id, { name: 'Autosave', content: values, isAutosave: true }).then(() => {
        if (revision === autosaveRevision.current) setAutosaveStatus('saved');
      }).catch(() => {
        if (revision === autosaveRevision.current) setAutosaveStatus('error');
      });
    }, 700);
    return () => clearTimeout(timer);
  }, [dirty, siteSlug, doc.id, values]);
  const save = async () => { autosaveRevision.current += 1; setAutosaveStatus('idle'); setBusy(true); try { await cmsContent.update(siteSlug, entityUid, doc.id, documentUpdatePayload(fields, values)); setSavedValues(values); setMessage('Brouillon enregistré.'); onSaved(); } catch { setMessage('Enregistrement impossible.'); } finally { setBusy(false); } };
  const action = async (label: string, run: () => Promise<unknown>) => { setBusy(true); try { await run(); setMessage(label); onSaved(); } catch { setMessage(`${label} impossible.`); } finally { setBusy(false); } };
  const slugField = fields.find((field) => field.fieldType === 'slug');
  const contentTabs = docEditTabs(fields);
  const generate = async () => { try { const source = String(values[fields.find((field) => field.fieldType === 'string')?.name ?? ''] ?? ''); const result = await cmsAdmin.generateSlug(siteSlug, entityUid, source); if (slugField) update(slugField.name, result.slug); setMessage('Slug généré.'); } catch { setMessage('Génération du slug impossible.'); } };
  return <View style={{gap:12,flexDirection:width>=900?'row':'column',alignItems:'flex-start'}}><View style={{flex:1,minWidth:0,gap:10}}><PresenceIndicator/><DraftsRevisionsBar onDraft={(name,note)=>void cmsCraft.draft(siteSlug,doc.id,{name,notes:note,content:values,isAutosave:false})} onRevisions={()=>void cmsCraft.revisions(siteSlug,doc.id).then(()=>setCompare(true))}/><Pressable onPress={()=>setCompare(true)}><ThemedText>Comparer les révisions</ThemedText></Pressable><ContextualFlowButtons siteSlug={siteSlug} document={{...doc,data:values}}/><ThemedText type="smallBold">{doc.status === 'published' ? 'Publié' : doc.status === 'modified' ? 'Modifié' : 'Brouillon'} · {doc.slug ?? doc.id}</ThemedText>
    <View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>{contentTabs.map(tab=><Pressable key={tab} onPress={()=>setContentTab(tab)}><ThemedText>{contentTab===tab?'● ':''}{tab}</ThemedText></Pressable>)}{([25,50,75,100] as const).map(value=><Pressable key={value} onPress={()=>setFieldWidth(value)}><ThemedText>{value}%</ThemedText></Pressable>)}</View>
    <LivePreviewSplitPane value={values} onShare={()=>void cmsAuthoringPro.share(siteSlug,entityUid,doc.id).then(r=>setMessage(r.url)).catch(()=>setMessage('Lien impossible à créer.'))}/><View style={{flexDirection:'row',flexWrap:'wrap',gap:12}}>{fields.filter(field=>docEditFieldTab(field)===contentTab).map((field) => <View key={field.name} {...(Platform.OS==='web'?{dataSet:{craftField:field.name}}:{})} style={{width:width>=900?`${fieldWidth}%`:'100%'}}><DocFieldInput siteSlug={siteSlug} field={field} components={components.data?.items as CmsComponent[] ?? []} value={values[field.name]} onChange={(value) => update(field.name, value)} /><FieldCommentsDrawer siteSlug={siteSlug} documentId={doc.id} field={field.name}/>{field.fieldType==='matrix'?<MatrixFieldEditor value={values[field.name]} onChange={value=>update(field.name,value)}/>:null}<FieldConditionBuilder onChange={rule=>{if(rule.field)update('_conditions',{...((values._conditions as object)||{}),[rule.field]:rule.value})}}/><ConditionBuilder onChange={rule=>update('_conditionRules',rule)}/>{field.fieldType === 'slug' ? <StudioBtn onPress={() => void generate()}><ThemedText>Générer le slug</ThemedText></StudioBtn> : null}</View>)}</View>
    {dirty && autosaveStatus !== 'idle' ? <ThemedText accessibilityRole={autosaveStatus === 'error' ? 'alert' : undefined} accessibilityLiveRegion={autosaveStatus === 'error' ? 'assertive' : 'polite'}>{autosaveStatus === 'pending' ? 'Modifications en attente d’autosauvegarde…' : autosaveStatus === 'saving' ? 'Autosauvegarde en cours…' : autosaveStatus === 'saved' ? 'Autosauvegarde enregistrée.' : 'Autosauvegarde impossible. Vos modifications ne sont pas enregistrées. Vérifiez la connexion, modifiez le contenu pour réessayer ou utilisez « Enregistrer brouillon ».'}</ThemedText> : null}
    <SplitSaveButton disabled={busy} onSave={()=>void save()} onContinue={()=>void save()} onDraft={()=>void action('Nouveau brouillon créé.',()=>cmsCraft.draft(siteSlug,doc.id,{name:'Nouveau brouillon',content:values,isAutosave:false}))}/><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}><StudioBtn disabled={busy} onPress={() => void save()}><ThemedText>Enregistrer brouillon</ThemedText></StudioBtn><StudioBtn disabled={busy} onPress={() => void action('Publié.', () => cmsContent.publish(siteSlug, entityUid, doc.id))}><ThemedText>Publier</ThemedText></StudioBtn><StudioBtn onPress={() => void action('Dépublié.', () => cmsContent.unpublish(siteSlug, entityUid, doc.id))}><ThemedText>Dépublier</ThemedText></StudioBtn><StudioBtn onPress={() => void action('Brouillon annulé.', () => cmsContent.discardDraft(siteSlug, entityUid, doc.id))}><ThemedText>Annuler brouillon</ThemedText></StudioBtn><StudioBtn onPress={() => void action('Copie créée.', () => cmsContent.clone(siteSlug, entityUid, doc.id))}><ThemedText>Dupliquer</ThemedText></StudioBtn><StudioBtn onPress={() => { if (!dirty || confirmDiscardChanges()) onClose(); }}><ThemedText>Fermer</ThemedText></StudioBtn></View>
    {workflows.data?.items.length ? <FormField label="Responsable" value={assignee} onChangeText={setAssignee} placeholder="Identifiant du membre" /> : null}
    {workflows.data?.items.flatMap((workflow) => workflow.stages.map((stage) => <StudioBtn key={stage.id} onPress={() => void action(`Étape : ${stage.name}`, () => cmsWorkflows.setStage(siteSlug, { documentId: doc.id, stageId: stage.id, assigneeId: assignee || undefined }))}><ThemedText>Étape : {stage.name}</ThemedText></StudioBtn>))}
    {(releases.data?.items ?? []).map((release) => <StudioBtn key={release.id} onPress={() => void action('Ajouté à la release.', () => cmsAdmin.addReleaseItem(siteSlug, release.id, { docRowId: doc.id, entityUid }))}><ThemedText>Ajouter à {release.name}</ThemedText></StudioBtn>)}
    <CompareRevisionsModal visible={compare} left={doc.data} right={values} onClose={()=>setCompare(false)}/>{message ? <ThemedText accessibilityRole={message.includes('impossible') ? 'alert' : undefined}>{message}</ThemedText> : null}
  </View><EntryDetailsPane status={status==='published'?'Publié':status==='scheduled'?'Programmé':status==='expired'?'Expiré':'Brouillon'} slug={doc.slug??''} locale={doc.locale} author={String((doc as unknown as Record<string,unknown>).author??'')} published={String((doc as unknown as Record<string,unknown>).publishedAt??'')} expires={String((doc as unknown as Record<string,unknown>).expiresAt??'')} busy={busy} onStatus={value=>setStatus(({Publié:'published',Programmé:'scheduled',Brouillon:'draft',Expiré:'expired'} as Record<string,string>)[value])} onSave={()=>void save()} onDraft={()=>void cmsContent.update(siteSlug,entityUid,doc.id,{data:values})} onPreview={()=>setMessage('Aperçu live prêt · ⌘P')}/></View>;
}
function initialDocumentValues(doc: CmsDocument, fields: CmsField[]) {
  const values = { ...doc.data };
  for (const field of fields.filter(item => item.fieldType === 'relation')) {
    if (!Object.prototype.hasOwnProperty.call(doc.relations ?? {}, field.name)) continue;
    const linked = doc.relations[field.name], entries = Array.isArray(linked) ? linked : linked ? [linked] : [];
    values[field.name] = entries.map(item => item.id);
  }
  return values;
}
function documentUpdatePayload(fields: CmsField[], values: Record<string, unknown>) {
  const relationFields = fields.filter(field => field.fieldType === 'relation'), names = new Set(relationFields.map(field => field.name));
  const data = Object.fromEntries(Object.entries(values).filter(([name]) => !names.has(name)));
  const relations = Object.fromEntries(relationFields.filter(field => Object.prototype.hasOwnProperty.call(values, field.name)).map(field => [field.name, values[field.name]]));
  return Object.keys(relations).length ? { data, relations } : { data };
}
