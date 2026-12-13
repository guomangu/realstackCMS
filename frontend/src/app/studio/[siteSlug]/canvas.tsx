import { useCallback, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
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
import { RegionVisibility } from '@/cms/studio/canvas/region-visibility';
import { carouselPreset } from '@/cms/studio/canvas/catalog';
import { resolveCanvasPageSelection } from '@/cms/studio/canvas-page-selection';
import type { CanvasNode } from '@/cms/types-canvas';
const regionsToCreate = [['header', '+ En-tête'], ['footer', '+ Pied de page'], ['announcement', '+ Bandeau'], ['sidebar', '+ Barre latérale']];
export default function CanvasScreen() {
  const params = useLocalSearchParams<{ pageId?: string }>(), router = useRouter(), slug = useStudioSiteSlug();
  const [target, setTarget] = useState('Pages'), [pageId, setPage] = useState(params.pageId ?? ''), [regionId, setRegion] = useState(''), [patternId, setPattern] = useState('');
  const [presetPageId, setPresetPageId] = useState(''), [presetTree, setPresetTree] = useState<CanvasNode[]>([]), [version, setVersion] = useState(0), [error, setError] = useState('');
  const pages = useCmsQuery(useCallback((s: AbortSignal) => cmsAdmin.listPages(slug, s), [slug]), `canvas-pages:${slug}`);
  const entities = useCmsQuery(useCallback((s: AbortSignal) => cmsAdmin.listEntityTypes(slug, s), [slug]), `canvas-entities:${slug}`);
  const contracts = useCmsQuery(useCallback((s: AbortSignal) => cmsCanvas.components(slug, s), [slug]), `canvas-components:${slug}`);
  const regions = useCmsQuery(useCallback((s: AbortSignal) => cmsCanvas.regions(slug, s), [slug]), `canvas-regions:${slug}`);
  const patterns = useCmsQuery(useCallback((s: AbortSignal) => cmsCanvas.patterns(slug, s), [slug]), `canvas-patterns:${slug}`);
  const items = (pages.data?.items ?? []) as { id: string; title: string; tree?: CanvasNode[] }[];
  const selectedPageId = resolveCanvasPageSelection(items, pageId);
  const page = items.find((item) => item.id === selectedPageId);
  const region = regions.data?.items.find(x => x.id === regionId), pattern = patterns.data?.items.find(x => x.id === patternId);
  const fields = entities.data?.items.flatMap(x => x.fields.map(f => f.name)) ?? [], entityUids = entities.data?.items.map(x => x.uid) ?? [];
  const save = async (tree: CanvasNode[]) => {
    if (target === 'Pages' && page) await cmsCanvas.page(slug, page.id, tree);
    else if (target === 'Régions Globales' && region) await cmsCanvas.saveRegion(slug, region.id, tree);
    else if (target === 'Patterns sauvegardés') { if (pattern) await cmsCanvas.patchPattern(slug, pattern.id, { name: pattern.name, tree }); else await cmsCanvas.savePattern(slug, { name: `Pattern ${Date.now()}`, tree }); }
    else throw new Error('Choisissez une cible à enregistrer.');
  };
  const preset = async () => { try { const tree = carouselPreset(), dest = page ?? items[0]; if (!dest) throw new Error('Créez une page avant d’insérer le carrousel.'); setTarget('Pages'); setPage(dest.id); await cmsCanvas.page(slug, dest.id, tree); setPresetPageId(dest.id); setPresetTree(tree); setVersion(v => v + 1); setError('Carrousel Articles ajouté.'); } catch (e) { setError(e instanceof Error ? e.message : 'Insertion impossible.'); } };
  const createRegion = async (key: string, label: string) => { try { const made = await cmsCanvas.createRegion(slug, { slug: key, name: label.replace(/^\+ /, ''), region: key, enabled: true, tree: [] }) as { id?: string; region?: { id: string } }; await regions.reload(); setRegion(made.id ?? made.region?.id ?? ''); setError('Région créée.'); } catch (e) { setError(e instanceof Error ? e.message : 'Création impossible.'); } };
  const applyRecipe = (id: string, label: string) => void cmsCanvas.applyRecipe(slug, id).then(async r => { await Promise.all([pages.reload(), regions.reload(), entities.reload()]); setPresetPageId(''); setVersion(v => v + 1); setError('Recette appliquée.'); if (r.homePageId) { setPage(r.homePageId); setTarget('Pages'); } }).catch(e => setError(e instanceof Error ? e.message : `${label} indisponible.`));
  return <ScreenShell title="Canvas visuel">
    <StudioBtn onPress={() => router.push(`/s/${slug}` as never)}><ThemedText>Voir le site public</ThemedText></StudioBtn>
    {(pages.loading||entities.loading||contracts.loading||regions.loading||patterns.loading)?<ThemedText>Chargement de Canvas…</ThemedText>:null}{pages.error||entities.error||contracts.error||regions.error||patterns.error?<ThemedText accessibilityRole="alert">{pages.error||entities.error||contracts.error||regions.error||patterns.error}</ThemedText>:null}{!pages.loading&&items.length===0&&target==='Pages'?<ThemedText>Créez une page pour commencer à construire votre site.</ThemedText>:null}
    <ChoiceRow options={['Pages', 'Régions Globales', 'Patterns sauvegardés']} selected={target} onSelect={setTarget} />
    {target === 'Pages' ? <ChoiceRow options={items.map(x => x.title)} selected={page?.title ?? ''} onSelect={v => setPage(items.find(x => x.title === v)?.id ?? '')} /> : null}
    {target === 'Régions Globales' ? <><ChoiceRow options={(regions.data?.items ?? []).map(x => x.name)} selected={region?.name ?? ''} onSelect={v => setRegion(regions.data?.items.find(x => x.name === v)?.id ?? '')} /><View>{regionsToCreate.map(([key, label]) => <StudioBtn key={key} onPress={() => void createRegion(key, label)}><ThemedText>{label}</ThemedText></StudioBtn>)}</View></> : null}
    {target === 'Régions Globales' && region ? <RegionVisibility siteSlug={slug} region={region} onApplied={regions.reload} /> : null}
    {target === 'Patterns sauvegardés' ? <><View>{(patterns.data?.items ?? []).map(x => <StudioBtn key={x.id} onPress={() => setPattern(x.id)}><ThemedText>{x.name}</ThemedText></StudioBtn>)}</View>{pattern ? <StudioBtn variant="danger" onPress={() => void cmsCanvas.deletePattern(slug, pattern.id).then(() => { setPattern(''); patterns.reload(); })}><ThemedText>Supprimer le pattern</ThemedText></StudioBtn> : null}</> : null}
    <StudioBtn onPress={() => void preset()}><ThemedText>Créer exemple Carrousel Articles</ThemedText></StudioBtn>
    {[['blog-carousel','Recette : Blog & Carrousel'],['directory-geo','Recette : Annuaire Local'],['catalog-vitrine','Recette : Catalogue Vitrine'],['social-community','Recette : Réseau Social'],['wiki-knowledge','Recette : Wiki Collaboratif']].map(([id,label]) => <StudioBtn key={id} onPress={() => applyRecipe(id,label)}><ThemedText>{label}</ThemedText></StudioBtn>)}
    {target === 'Patterns sauvegardés' && pattern ? <CanvasEditor key={pattern.id} siteSlug={slug} initial={pattern.tree} contracts={contracts.data?.items ?? []} patterns={patterns.data?.items ?? []} fields={fields} entities={entityUids} onSave={save} /> : target === 'Pages' && page ? <CanvasEditor key={`${page.id}-${version}`} siteSlug={slug} initial={presetPageId === page.id ? presetTree : page.tree ?? []} contracts={contracts.data?.items ?? []} patterns={patterns.data?.items ?? []} fields={fields} entities={entityUids} onSave={save} /> : target === 'Régions Globales' && region ? <CanvasEditor key={region.id} siteSlug={slug} initial={region.tree} contracts={contracts.data?.items ?? []} patterns={patterns.data?.items ?? []} fields={fields} entities={entityUids} onSave={save} /> : null}
    {error ? <ThemedText accessibilityRole="alert">{error}</ThemedText> : null}
  </ScreenShell>;
}
