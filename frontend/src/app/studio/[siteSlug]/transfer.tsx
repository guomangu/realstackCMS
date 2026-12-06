import { useState } from 'react';
import { StudioBtn } from '@/cms/studio/studio-btn';
import { useStudioSiteSlug } from '@/cms/studio/use-studio-site-slug';
import { FormField } from '@/cms/studio/form-field';
import { ChoiceRow } from '@/cms/studio/choice-row';
import { GlassSurface } from '@/components/glass-surface';
import { ThemedText } from '@/components/themed-text';
import { ScreenShell } from '@/cms/studio/screen-shell';
import { cmsTransfer } from '@/cms/api/cms-transfer-client';
const STAGES = ['schemas', 'content', 'media', 'config'];
export default function TransferScreen() {
  const slug = useStudioSiteSlug(); const [stages, setStages] = useState(STAGES); const [bundle, setBundle] = useState(''); const [dryRun, setDryRun] = useState(true); const [strategy, setStrategy] = useState('merge'); const [message, setMessage] = useState('');
  const exportData = async () => { try { const result = await cmsTransfer.export(slug); const output = JSON.stringify({ ...result, stages }); setBundle(output); if (typeof document !== 'undefined') { const link = document.createElement('a'); link.href = URL.createObjectURL(new Blob([output], { type: 'application/json' })); link.download = `${slug}-transfer.json`; link.click(); URL.revokeObjectURL(link.href); } } catch { setMessage('Export indisponible.'); } };
  const importData = async () => { try { const result = await cmsTransfer.import(slug, JSON.parse(bundle), dryRun, strategy); setMessage(dryRun ? 'Prévisualisation terminée ; confirmez en désactivant dry run.' : 'Import terminé.'); return result; } catch (error) { setMessage(error instanceof Error ? error.message : 'Import impossible.'); } };
  return <ScreenShell title="Transfert de données"><GlassSurface><ThemedText type="smallBold">Export</ThemedText><ChoiceRow options={STAGES} selected={stages[0] ?? ''} onSelect={(value) => setStages(stages.includes(value) ? stages.filter((item) => item !== value) : [...stages, value])} /><StudioBtn onPress={() => void exportData()}><ThemedText>Télécharger le bundle JSON</ThemedText></StudioBtn></GlassSurface>
    <GlassSurface><ThemedText type="smallBold">Import</ThemedText><FormField label="Bundle JSON" value={bundle} onChangeText={setBundle} multiline /><StudioBtn onPress={() => setDryRun(!dryRun)}><ThemedText>Dry run : {dryRun ? 'Activé' : 'Désactivé'}</ThemedText></StudioBtn><ChoiceRow options={['merge', 'restore', 'skip']} selected={strategy} onSelect={setStrategy} /><StudioBtn onPress={() => void importData()}><ThemedText>Analyser / importer</ThemedText></StudioBtn>{message ? <ThemedText>{message}</ThemedText> : null}</GlassSurface>
  </ScreenShell>;
}
