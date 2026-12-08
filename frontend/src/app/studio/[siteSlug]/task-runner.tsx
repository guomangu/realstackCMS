import { useEffect, useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { View, TextInput } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { GlassSurface } from '@/components/glass-surface';
import { StudioBtn } from '@/cms/studio/studio-btn';
import { ScreenShell } from '@/cms/studio/screen-shell';
import { TaskRun, createAdminTask, listAdminTaskRuns, runAdminTask } from '@/cms/api/cms-task-runner-client';

export default function TaskRunnerScreen() {
  const { siteSlug } = useLocalSearchParams<{ siteSlug: string }>();
  const [items, setItems] = useState<TaskRun[]>([]);
  const [name, setName] = useState('');
  const load = () => listAdminTaskRuns(siteSlug).then((result) => setItems(result.items ?? [])).catch(() => {});
  const run = (id: string) => void runAdminTask(siteSlug, id).then(load);
  useEffect(() => { void load(); }, [siteSlug]);
  return <ScreenShell title="File des tâches"><View style={{ width: '100%', gap: 12 }}>
    <GlassSurface><TextInput value={name} onChangeText={setName} placeholder="Nom de tâche" />
      <StudioBtn onPress={() => void createAdminTask(siteSlug, { name }).then(load)}><ThemedText>Créer une tâche</ThemedText></StudioBtn>
    </GlassSurface>{items.map((task) => {
      const steps = (task as TaskRun & { steps?: { name?: string; status?: string; log?: string }[] }).steps ?? [];
      return <GlassSurface key={task.id}><ThemedText type="subtitle">{task.name} · {task.status}</ThemedText>
        {steps.map((step, index) => <ThemedText key={`${task.id}-${index}`}>{step.name ?? `Étape ${index + 1}`} · {step.status ?? '—'}{step.log ? ` · ${step.log}` : ''}</ThemedText>)}
        {task.output ? <ThemedText>{task.output}</ThemedText> : null}
        <StudioBtn onPress={() => run(task.id)}><ThemedText>{task.status === 'failed' ? 'Retry Run' : 'Exécuter'}</ThemedText></StudioBtn>
      </GlassSurface>;
    })}</View></ScreenShell>;
}
