import { useCallback, useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { useStudioSiteSlug } from '@/cms/studio/use-studio-site-slug';
import { ScreenShell } from '@/cms/studio/screen-shell';
import { StudioBtn } from '@/cms/studio/studio-btn';
import { ChoiceRow } from '@/cms/studio/choice-row';
import { ThemedText } from '@/components/themed-text';
import { useCmsQuery } from '@/cms/hooks/use-cms-query';
import { cmsAdmin } from '@/cms/api/cms-admin-client';
import { cmsCanvas } from '@/cms/api/cms-canvas-client';
import { CanvasEditor } from '@/cms/studio/canvas/canvas-editor';
import { carouselPreset } from '@/cms/studio/canvas/catalog';
import type { CanvasNode } from '@/cms/types-canvas';
export default function CanvasScreen() {
  const params = useLocalSearchParams<{ pageId?: string }>(); const slug = useStudioSiteSlug(); const [target, setTarget] = useState('Pages'); const [pageId, setPage] = useState(params.pageId ?? ''); const [regionId, setRegion] = useState(''); const [patternId, setPattern] = useState(''); const [presetPageId, setPresetPageId] = useState(''); const [presetTree, setPresetTree] = useState<CanvasNode[]>([]); const [presetVersion, setPresetVersion] = useState(0); const [error, setError] = useState('');
  const pages = useCmsQuery(useCallback((s: AbortSignal) => cmsAdmin.listPages(slug, s), [slug]), `canvas-pages:${slug}`);
  const entities = useCmsQuery(useCallback((s: AbortSignal) => cmsAdmin.listEntityTypes(slug, s), [slug]), `canvas-entities:${slug}`);
  const contracts = useCmsQuery(useCallback((s: AbortSignal) => cmsCanvas.components(slug, s), [slug]), `canvas-components:${slug}`);
  const regions = useCmsQuery(useCallback((s: AbortSignal) => cmsCanvas.regions(slug, s), [slug]), `canvas-regions:${slug}`);
  const patterns = useCmsQuery(useCallback((s: AbortSignal) => cmsCanvas.patterns(slug, s), [slug]), `canvas-patterns:${slug}`);
  const pageItems = (pages.data?.items ?? []) as { id: string; title: string; tree?: CanvasNode[] }[]; const page = pageItems.find((item) => item.id === pageId);
  const region = regions.data?.items.find((item) => item.id === regionId);
  const save = async (tree: CanvasNode[]) => { if (target === 'Pages' && page) await cmsCanvas.page(slug, page.id, tree); else if (target === 'Régions Globales' && region) await cmsCanvas.saveRegion(slug, region.id, tree); else if (target === 'Patterns sauvegardés') { const current = patterns.data?.items.find((item) => item.id === patternId); if (current) await cmsCanvas.patchPattern(slug, current.id, { name: current.name, tree }); else await cmsCanvas.savePattern(slug, { name: `Pattern ${Date.now()}`, tree }); } else throw new Error('Choisissez une cible à enregistrer.'); };
  const preset = async () => { try { const tree = carouselPreset(); setTarget('Pages'); const destination = page ?? pageItems[0]; if (!destination) throw new Error('Créez une page avant d’insérer le carrousel.'); setPage(destination.id); await cmsCanvas.page(slug, destination.id, tree); setPresetPageId(destination.id); setPresetTree(tree); setPresetVersion((value) => value + 1); setError('Carrousel Articles ajouté.'); } catch (reason) { setError(reason instanceof Error ? reason.message : 'Insertion impossible.'); } };
  return <ScreenShell title="Canvas visuel"><ChoiceRow options={['Pages', 'Régions Globales', 'Patterns sauvegardés']} selected={target} onSelect={setTarget} />
    {target === 'Pages' ? <ChoiceRow options={pageItems.map((item) => item.title)} selected={page?.title ?? ''} onSelect={(value) => setPage(pageItems.find((item) => item.title === value)?.id ?? '')} /> : null}
    {target === 'Régions Globales' ? <ChoiceRow options={(regions.data?.items ?? []).map((item) => item.name)} selected={region?.name ?? ''} onSelect={(value) => setRegion(regions.data?.items.find((item) => item.name === value)?.id ?? '')} /> : null}
    {target === 'Patterns sauvegardés' ? <View>{(patterns.data?.items ?? []).map((item) => <StudioBtn key={item.id} onPress={() => setPattern(item.id)}><ThemedText>{item.name}</ThemedText></StudioBtn>)}</View> : null}
    <StudioBtn onPress={() => void preset()}><ThemedText>Créer exemple Carrousel Articles</ThemedText></StudioBtn>{[['blog-carousel','Recette : Blog & Carrousel'],['directory-geo','Recette : Annuaire Local'],['catalog-vitrine','Recette : Catalogue Vitrine']].map(([id,label]) => <StudioBtn key={id} onPress={() => void cmsCanvas.applyRecipe(slug,id).then(async r => { await Promise.all([pages.reload(),regions.reload(),entities.reload()]); setPresetPageId(''); setPresetVersion(v => v + 1); setError('Recette appliquée.'); if(r.homePageId){setPage(r.homePageId);setTarget('Pages');} }).catch(e => setError(e instanceof Error ? e.message : 'Recette indisponible.'))}><ThemedText>{label}</ThemedText></StudioBtn>)}
    {target === 'Patterns sauvegardés' && patterns.data?.items.find((item) => item.id === patternId) ? <CanvasEditor key={patternId} siteSlug={slug} initial={patterns.data.items.find((item) => item.id === patternId)!.tree} contracts={contracts.data?.items ?? []} patterns={patterns.data?.items ?? []} fields={[]} onSave={save} /> : page ? <CanvasEditor key={`${page.id}-${presetVersion}`} siteSlug={slug} initial={presetPageId === page.id ? presetTree : page.tree ?? []} contracts={contracts.data?.items ?? []} patterns={patterns.data?.items ?? []} fields={entities.data?.items.flatMap((item) => item.fields.map((field) => field.name)) ?? []} entities={entities.data?.items.map((item) => item.uid) ?? []} onSave={save} /> : target === 'Régions Globales' && region ? <CanvasEditor key={region.id} siteSlug={slug} initial={region.tree} contracts={contracts.data?.items ?? []} patterns={patterns.data?.items ?? []} fields={[]} onSave={save} /> : null}
    {error ? <ThemedText accessibilityRole="alert">{error}</ThemedText> : null}</ScreenShell>;
}
