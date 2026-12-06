import { useState } from 'react';
import { StudioBtn, studioButtonStyles } from '@/cms/studio/studio-btn';
import { View } from 'react-native';
import type { WorkflowDef, WorkflowStage } from '../types-parity';
import { cmsWorkflows } from '../api/cms-workflows-client';
import { FormField } from './form-field';
import { ChoiceRow } from './choice-row';
import { GlassSurface } from '@/components/glass-surface';
import { ThemedText } from '@/components/themed-text';
const colors = ['#4945ff', '#328048', '#d9822b', '#d02b20', '#663399'];
export function WorkflowEditor({ siteSlug, workflow, entities, onSaved, onCancel }: { siteSlug: string; workflow: WorkflowDef | null; entities: string[]; onSaved: () => void; onCancel: () => void }) {
  const [name, setName] = useState(workflow?.name ?? ''); const [stages, setStages] = useState<WorkflowStage[]>(workflow?.stages ?? []); const [entityTypes, setEntities] = useState<string[]>([]); const [requiredStageId, setRequired] = useState(''); const [roles, setRoles] = useState('editor, admin'); const [error, setError] = useState('');
  const add = () => setStages([...stages, { id: `stage-${Date.now()}`, name: `Étape ${stages.length + 1}`, color: colors[stages.length % colors.length], position: stages.length, roles: [] }]);
  const move = (index: number, offset: number) => { const next = [...stages]; const target = index + offset; if (target < 0 || target >= next.length) return; [next[index], next[target]] = [next[target], next[index]]; setStages(next.map((stage, position) => ({ ...stage, position }))); };
  const save = async () => { try { const body = { name, stages, entityTypes, requiredStageId: requiredStageId || null, rolePermissions: roles.split(',').map((item) => item.trim()).filter(Boolean) }; if (workflow) await cmsWorkflows.update(siteSlug, workflow.id, body); else await cmsWorkflows.create(siteSlug, body); setError(''); onSaved(); } catch (reason) { setError(reason instanceof Error ? reason.message : 'Workflow impossible à enregistrer.'); } };
  return <GlassSurface><ThemedText type="smallBold">{workflow ? 'Modifier le workflow' : 'Nouveau workflow'}</ThemedText><FormField label="Nom" value={name} onChangeText={setName} />
    <ChoiceRow options={entities} selected={entityTypes[0] ?? ''} onSelect={(value) => setEntities(entityTypes.includes(value) ? entityTypes.filter((item) => item !== value) : [...entityTypes, value])} />
    <FormField label="Rôles autorisés (virgules)" value={roles} onChangeText={setRoles} /><ChoiceRow options={stages.map((stage) => stage.name)} selected={stages.find((stage) => stage.id === requiredStageId)?.name ?? ''} onSelect={(value) => setRequired(stages.find((stage) => stage.name === value)?.id ?? '')} />
    {stages.map((stage, index) => <View key={stage.id} style={studioButtonStyles.rowWrap}><FormField label={`Étape ${index + 1}`} value={stage.name} onChangeText={(value) => setStages(stages.map((item) => item.id === stage.id ? { ...item, name: value } : item))} /><ChoiceRow options={colors} selected={stage.color} onSelect={(color) => setStages(stages.map((item) => item.id === stage.id ? { ...item, color } : item))} /><StudioBtn accessibilityLabel="Monter l’étape" onPress={() => move(index, -1)}><ThemedText>↑</ThemedText></StudioBtn><StudioBtn accessibilityLabel="Descendre l’étape" onPress={() => move(index, 1)}><ThemedText>↓</ThemedText></StudioBtn></View>)}
    {error ? <ThemedText accessibilityRole="alert">{error}</ThemedText> : null}
    <View style={studioButtonStyles.rowWrap}><StudioBtn onPress={add}><ThemedText>+ Ajouter une étape</ThemedText></StudioBtn><StudioBtn variant="primary" disabled={!name.trim()} onPress={() => void save()}><ThemedText style={{ color: '#fff' }}>Enregistrer</ThemedText></StudioBtn><StudioBtn onPress={onCancel}><ThemedText>Annuler</ThemedText></StudioBtn></View>
  </GlassSurface>;
}
