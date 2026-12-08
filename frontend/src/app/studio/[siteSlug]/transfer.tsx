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
const STAGE_LABELS = ['Schémas', 'Contenus', 'Médias', 'Configuration'];
const STRATEGIES: [string, string][] = [['merge', 'Fusionner'], ['restore', 'Restaurer'], ['skip', 'Ignorer']];
export default function TransferScreen() {
  const slug = useStudioSiteSlug(); const [stages, setStages] = useState(STAGES); const [bundle, setBundle] = useState(''); const [dryRun, setDryRun] = useState(true); const [strategy, setStrategy] = useState('merge'); const [message, setMessage] = useState(''); const [checkpoints, setCheckpoints] = useState<{label:string;data:string}[]>([]);
  const exportData = async () => { try { const result = await cmsTransfer.export(slug); const output = JSON.stringify({ ...result, stages }); setBundle(output); setCheckpoints((items)=>[{label:new Date().toLocaleString(),data:output},...items]); if (typeof document !== 'undefined') { const link = document.createElement('a'); link.href = URL.createObjectURL(new Blob([output], { type: 'application/json' })); link.download = `${slug}-backup.json`; link.click(); URL.revokeObjectURL(link.href); } } catch { setMessage('Export indisponible.'); } };
  const importData = async () => { try { const result = await cmsTransfer.import(slug, JSON.parse(bundle), dryRun, strategy); setMessage(dryRun ? 'Prévisualisation terminée ; confirmez en désactivant dry run.' : 'Import terminé.'); return result; } catch (error) { setMessage(error instanceof Error ? error.message : 'Import impossible.'); } };
  return <ScreenShell title="Sauvegarde et restauration"><GlassSurface><ThemedText type="smallBold">Exporter la sauvegarde · sélectionnez les données à inclure</ThemedText><ChoiceRow options={STAGE_LABELS} selected={STAGE_LABELS[STAGES.indexOf(stages[0] ?? '')] ?? ''} onSelect={(label) => { const value = STAGES[STAGE_LABELS.indexOf(label)]; setStages(stages.includes(value) ? stages.filter((item) => item !== value) : [...stages, value]); }} /><StudioBtn accessibilityLabel="Télécharger le bundle JSON" onPress={() => void exportData()}><ThemedText>Télécharger le bundle JSON</ThemedText></StudioBtn>{checkpoints.map((checkpoint,index)=><StudioBtn key={`${checkpoint.label}-${index}`} onPress={()=>setBundle(checkpoint.data)}><ThemedText>Point de restauration {checkpoint.label} · Restaurer</ThemedText></StudioBtn>)}</GlassSurface>
    <GlassSurface><ThemedText type="smallBold">Restaurer un point de contrôle</ThemedText><FormField label="Fichier JSON" value={bundle} onChangeText={setBundle} multiline /><StudioBtn onPress={() => setDryRun(!dryRun)}><ThemedText>Simulation : {dryRun ? 'Activée' : 'Désactivée'}</ThemedText></StudioBtn><ChoiceRow options={STRATEGIES.map(([,label])=>label)} selected={STRATEGIES.find(([value])=>value===strategy)?.[1]??''} onSelect={label=>setStrategy(STRATEGIES.find(([,value])=>value===label)?.[0]??'merge')} /><StudioBtn onPress={() => void importData()}><ThemedText>Analyser / importer</ThemedText></StudioBtn>{message ? <ThemedText>{message}</ThemedText> : null}</GlassSurface>
  </ScreenShell>;
}
