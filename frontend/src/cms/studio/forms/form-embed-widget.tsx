import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { cmsForms, type FormDef, type FormFieldDef } from '@/cms/api/cms-forms-client';
import { ChoiceRow } from '@/cms/studio/choice-row';
import { FormField } from '@/cms/studio/form-field';
import { StudioBtn } from '@/cms/studio/studio-btn';
import { ThemedText } from '@/components/themed-text';
import type { FieldSlotBinding } from '@/cms/types';
import { computeFormValues, evalFormCondition } from './form-runtime-logic';
const buttonStyle = StyleSheet.flatten([{ gap: 10 }]);
export function FormEmbedWidget({ binding, siteSlug: explicitSlug, formUid: explicitUid }: { binding?: FieldSlotBinding; siteSlug?: string; formUid?: string }) {
  const params = useLocalSearchParams<{ siteSlug?: string }>(), siteSlug = explicitSlug ?? String(params.siteSlug ?? '');
  const formUid = explicitUid ?? String((binding as unknown as { meta?: Record<string, unknown> } | undefined)?.meta?.formUid ?? '');
  const [form, setForm] = useState<FormDef | null>(null), [values, setValues] = useState<Record<string, unknown>>({}), [message, setMessage] = useState('');
  const [step, setStep] = useState(0), [submission, setSubmission] = useState<{ id: string; editToken?: string } | null>(null);
  useEffect(() => { if (!siteSlug || !formUid) return; let live = true; cmsForms.getPublic(siteSlug, formUid).then(schema => { if (live) { setForm(schema); setValues(computeFormValues(schema.fields, {})); } }).catch(e => live && setMessage(e instanceof Error ? e.message : 'Formulaire indisponible.')); return () => { live = false; }; }, [siteSlug, formUid]);
  if (!formUid) return <ThemedText>FormEmbedWidget : meta.formUid requis.</ThemedText>;
  if (!form) return <ThemedText>{message || 'Chargement du formulaire…'}</ThemedText>;
  const visibleSteps = (form.steps?.length ? form.steps : [{ id: 'all', label: '', fields: form.fields.map(f => f.name) }]).filter(s => evalFormCondition((s as typeof s & { condition?: import('@/cms/api/cms-forms-client').FormCondition }).condition, values));
  const current = Math.min(step, Math.max(0, visibleSteps.length - 1));
  const activeStep = visibleSteps[current], configured = activeStep?.fields ?? [];
  const stepFields = configured.length ? new Set(configured) : new Set(form.fields.filter(f => !f.stepId || f.stepId === activeStep?.id).map(f => f.name));
  const activeFields = form.fields.filter(f => stepFields.has(f.name) && evalFormCondition(f.showIf, values));
  const update = (key: string, value: unknown) => setValues(v => computeFormValues(form.fields, { ...v, [key]: value }));
  const submit = async (draft = false) => { try { const result = submission?.editToken && submission.id ? await cmsForms.updateSubmissionPublic(siteSlug, formUid, submission.id, { data: values, draft }, submission.editToken) : await cmsForms.submitPublic(siteSlug, formUid, values, undefined, { draft }); if (result.id) setSubmission(current => ({ id: result.id!, editToken: result.editToken ?? current?.editToken })); setMessage(result.targetDocumentId ? `Merci, votre contenu a été créé (${result.targetDocumentId}).` : draft ? 'Brouillon enregistré.' : 'Merci, votre réponse a été envoyée.'); } catch (e) { setMessage(e instanceof Error ? e.message : 'Envoi impossible.'); } };
  const field = (item: FormFieldDef) => item.type === 'repeater' ? <Repeater key={item.name} item={item} value={values[item.name]} onChange={v => update(item.name, v)} /> : <FormInput key={item.name} item={item} value={values[item.name]} onChange={v => update(item.name, v)} />;
  return <View style={buttonStyle}>{visibleSteps.length > 1 ? <><View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>{visibleSteps.map((item, index) => <StudioBtn key={item.id} disabled={index > current} onPress={() => index < current && setStep(index)}><ThemedText>{index + 1}. {item.label || `Étape ${index + 1}`}</ThemedText></StudioBtn>)}</View><View testID="wizard-progress" style={{ height: 6, backgroundColor: '#d9dee8', borderRadius: 4 }}><View style={{ width: `${Math.round((current + 1) / visibleSteps.length * 100)}%`, height: 6, backgroundColor: '#4f46e5', borderRadius: 4 }} /></View><ThemedText>Étape {current + 1} / {visibleSteps.length}</ThemedText></> : null}{activeFields.map(field)}{current > 0 ? <StudioBtn onPress={() => setStep(current - 1)}><ThemedText>Précédent</ThemedText></StudioBtn> : null}{current < visibleSteps.length - 1 ? <StudioBtn onPress={() => { const missing = activeFields.find(f => f.required && evalFormCondition(f.requiredIf, values) && !String(values[f.name] ?? '').trim()); if (missing) setMessage(`${missing.label} est obligatoire.`); else { setMessage(''); setStep(current + 1); } }}><ThemedText>Suivant</ThemedText></StudioBtn> : <><StudioBtn onPress={() => void submit(true)}><ThemedText>Enregistrer brouillon</ThemedText></StudioBtn><StudioBtn variant="primary" onPress={() => void submit()}><ThemedText>{submission?.editToken ? 'Modifier ma soumission' : 'Envoyer'}</ThemedText></StudioBtn></>}{message ? <ThemedText>{message}</ThemedText> : null}</View>;
}
function FormInput({ item, value, onChange }: { item: FormFieldDef; value: unknown; onChange: (value: unknown) => void }) {
  if (item.type === 'computed' || item.computed) return <ThemedText>{item.label} : {String(value ?? '')}</ThemedText>;
  if (item.type === 'checkbox') return <StudioBtn onPress={() => onChange(!value)}><ThemedText>{value ? '✓ ' : ''}{item.label}</ThemedText></StudioBtn>;
  if (item.type === 'select') return <View><ThemedText>{item.label}</ThemedText><ChoiceRow options={item.options ?? []} selected={String(value ?? '')} onSelect={onChange} /></View>;
  return <FormField label={item.label} value={String(value ?? '')} onChangeText={text => onChange(item.type === 'number' ? Number(text) : text)} keyboardType={item.type === 'number' ? 'numeric' : item.type === 'email' ? 'email-address' : 'default'} multiline={item.type === 'textarea'} />;
}
function Repeater({ item, value, onChange }: { item: FormFieldDef; value: unknown; onChange: (value: unknown[]) => void }) {
  const rows = Array.isArray(value) ? value as Record<string, unknown>[] : [];
  const bounds = item as FormFieldDef & { minItems?: number; maxItems?: number }, minimum = bounds.minItems ?? 0, maximum = bounds.maxItems ?? Infinity;
  const move=(from:number,to:number)=>{if(to<0||to>=rows.length)return;const next=[...rows];[next[from],next[to]]=[next[to],next[from]];onChange(next);};
  return <View style={{ gap: 8 }}><ThemedText type="smallBold">{item.label}</ThemedText>{rows.map((row, i) => <View key={`${item.name}-${i}`}>{(item.subFields ?? []).map(sub => <FormInput key={sub.name} item={sub} value={row[sub.name]} onChange={v => onChange(rows.map((r, n) => n === i ? { ...r, [sub.name]: v } : r))} />)}<View style={{flexDirection:'row',flexWrap:'wrap'}}><StudioBtn disabled={i===0} accessibilityLabel="Monter la ligne" onPress={()=>move(i,i-1)}><ThemedText>↑</ThemedText></StudioBtn><StudioBtn disabled={i===rows.length-1} accessibilityLabel="Descendre la ligne" onPress={()=>move(i,i+1)}><ThemedText>↓</ThemedText></StudioBtn>{rows.length > minimum ? <StudioBtn onPress={() => onChange(rows.filter((_, n) => n !== i))}><ThemedText>Retirer</ThemedText></StudioBtn> : null}</View></View>)}{rows.length < maximum ? <StudioBtn onPress={() => onChange([...rows, {}])}><ThemedText>+ Ajouter</ThemedText></StudioBtn> : null}</View>;
}
