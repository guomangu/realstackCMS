import { useState } from 'react';
import { View } from 'react-native';
import { ChoiceRow } from '@/cms/studio/choice-row';
import { StudioBtn } from '@/cms/studio/studio-btn';
import { ThemedText } from '@/components/themed-text';
import { cmsCanvas } from '@/cms/api/cms-canvas-client';
import type { GlobalRegion } from '@/cms/types-canvas';
const presets = { 'Toutes les pages': {}, 'Accueil uniquement': { includePaths: ['/'] }, 'Hors articles': { excludePaths: ['/articles'] } };
export function RegionVisibility({ siteSlug, region, onApplied }: { siteSlug: string; region: GlobalRegion; onApplied?: () => void }) {
  const [selected, setSelected] = useState<keyof typeof presets>('Toutes les pages');
  const apply = async () => { await cmsCanvas.saveRegion(siteSlug, region.id, { tree: region.tree, visibilityRules: presets[selected] }); onApplied?.(); };
  return <View style={{ gap: 8 }}><ThemedText type="smallBold">Visibilité de {region.name}</ThemedText><ChoiceRow options={Object.keys(presets)} selected={selected} onSelect={value => setSelected(value as keyof typeof presets)} /><StudioBtn onPress={() => void apply()}><ThemedText>Appliquer visibilité</ThemedText></StudioBtn></View>;
}
