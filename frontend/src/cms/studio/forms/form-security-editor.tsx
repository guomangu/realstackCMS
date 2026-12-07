import { View } from 'react-native';
import { StudioBtn } from '@/cms/studio/studio-btn';
import { ThemedText } from '@/components/themed-text';
import type { FormDef } from '@/cms/api/cms-forms-client';
export function FormSecurityEditor({ form, onChange }: { form: FormDef; onChange: (patch: Partial<FormDef>) => void }) {
 const policy = form.accessPolicy ?? {}; const role = String(policy.submitRole ?? 'public');
 const setRole = (submitRole: string) => onChange({ accessPolicy: { ...policy, submitRole } });
 return <View style={{ gap: 8 }}><ThemedText type="smallBold">Sécurité et étapes</ThemedText><View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>{[['Public','public'],['Connecté','authenticated'],['Rôles','roles']].map(([label,value]) => <StudioBtn key={value} onPress={() => setRole(value)}><ThemedText>{role === value ? '✓ ' : ''}{label}</ThemedText></StudioBtn>)}</View><StudioBtn onPress={() => onChange({ accessPolicy: { ...policy, editOwn: !policy.editOwn } })}><ThemedText>{policy.editOwn ? '✓ ' : ''}Autoriser modification propriétaire (edit-own)</ThemedText></StudioBtn><StudioBtn onPress={() => onChange({ moderationEnabled: !form.moderationEnabled })}><ThemedText>{form.moderationEnabled ? '✓ ' : ''}Modération avant publication</ThemedText></StudioBtn><StudioBtn onPress={() => onChange({ steps: [...(form.steps ?? []), { id: `step-${(form.steps?.length ?? 0)+1}`, label: `Étape ${(form.steps?.length ?? 0)+1}`, fields: [] }] })}><ThemedText>+ Étape</ThemedText></StudioBtn></View>;
}
