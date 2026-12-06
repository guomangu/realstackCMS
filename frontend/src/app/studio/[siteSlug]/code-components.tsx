import { useState } from 'react';
import { ScreenShell } from '@/cms/studio/screen-shell';
import { FormField } from '@/cms/studio/form-field';
import { CodeContractBuilder, type CodeProp, type CodeSlot } from '@/cms/studio/code-contract-builder';
import { CodePreview } from '@/cms/studio/code-preview';
import { useStudioSiteSlug } from '@/cms/studio/use-studio-site-slug';
import { cmsCanvas } from '@/cms/api/cms-canvas-client';
import { ThemedText } from '@/components/themed-text';
export default function CodeComponentsScreen() {
  const slug = useStudioSiteSlug(); const [uid, setUid] = useState('custom/banner'); const [label, setLabel] = useState('Bannière personnalisée'); const [code, setCode] = useState("document.getElementById('root').textContent='Mon composant';"); const [contract, setContract] = useState({ props: [] as CodeProp[], slots: [] as CodeSlot[] }); const [error, setError] = useState('');
  const publish = async () => { try { await cmsCanvas.saveComponent(slug, { uid, name: label, category: 'Code Lab', kind: 'code', propsSchema: Object.fromEntries(contract.props.map((p) => [p.name, p.type])), slotsSchema: Object.fromEntries(contract.slots.map((s) => [s.name, { allowedComponents: ['*'] }])), codeTemplate: code, isPublished: true }); setError('Publié dans la palette.'); } catch (reason) { setError(reason instanceof Error ? reason.message : 'Publication impossible.'); } };
  return <ScreenShell title="Lab des composants code"><FormField label="Identifiant UID" value={uid} onChangeText={setUid} /><FormField label="Nom affiché" value={label} onChangeText={setLabel} /><CodeContractBuilder onChange={(props, slots) => setContract({ props, slots })} /><CodePreview code={code} onCode={setCode} onPublish={() => void publish()} />{error ? <ThemedText accessibilityRole={error.includes('impossible') ? 'alert' : undefined}>{error}</ThemedText> : null}</ScreenShell>;
}
