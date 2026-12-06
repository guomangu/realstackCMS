import { afterEach, describe, expect, it, vi } from 'vitest';
import React from 'react';
vi.mock('expo-router', () => ({ Link: ({ href, children }: { href: string; children: React.ReactElement }) => React.cloneElement(children as React.ReactElement<Record<string, unknown>>, { href }), useLocalSearchParams: () => ({}) }));
import { useState } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { NodeTree } from '../src/cms/studio/canvas/node-tree';
import { PropsInspector } from '../src/cms/studio/canvas/props-inspector';
import { CanvasEditor } from '../src/cms/studio/canvas/canvas-editor';
import { CANVAS_COMPONENTS } from '../src/cms/studio/canvas/catalog';
import { CanvasRenderer } from '../src/cms/renderer/canvas-renderer';
import { ViewBuilderOptions } from '../src/cms/studio/view-builder-options';
import { VisualQueryControls } from '../src/cms/studio/canvas/visual-query-controls';
import type { CanvasNode } from '../src/cms/types-canvas';
import { cmsCanvas } from '../src/cms/api/cms-canvas-client';
vi.hoisted(() => { Object.assign(globalThis, { __DEV__: false }); });
vi.mock('../src/cms/studio/media-picker-modal', () => ({ MediaPickerModal: ({ visible }: { visible: boolean }) => visible ? <div>DAM modal opened</div> : null }));
vi.mock('../src/cms/studio/relation-doc-picker', () => ({ RelationDocPicker: () => null }));
vi.mock('../src/cms/studio/richtext-editor', () => ({ RichtextEditor: () => null }));
vi.mock('../src/cms/studio/blocks-editor', () => ({ BlocksEditor: () => null }));
import { DocFieldInput } from '../src/cms/studio/doc-field-input';
import { waitFor } from '@testing-library/react';
afterEach(() => cleanup());
const node: CanvasNode = { id: 'grid', type: 'Grid', slots: { items: [] } };
describe('visual Canvas and Views', () => {
  it('renders nested slot controls and adds a child into a layer slot', () => {
    const changed = vi.fn(); render(<NodeTree nodes={[node]} onChange={changed} onInspect={vi.fn()} onSavePattern={vi.fn()} />);
    expect(screen.getByText('Slot: items')).toBeTruthy(); fireEvent.click(screen.getByText('+ Ajouter dans items')); expect(changed).toHaveBeenCalled();
  });
  it('switches fixed props to loop data bindings with field path buttons', () => {
    const hero = { id: 'hero', type: 'ContentCard', props: { title: 'Bonjour' } };
    function Harness() { const [node, setNode] = useState<CanvasNode>(hero); return <PropsInspector node={node} contract={CANVAS_COMPONENTS.find((item) => item.type === 'ContentCard')} fields={['title', 'slug']} loop onChange={setNode} />; }
    render(<Harness />);
    fireEvent.click(screen.getAllByRole('button', { name: 'Lier à une donnée' })[0]); expect(screen.getByText('loop_item.coverImage.url')).toBeTruthy();
  });
  it('exposes v2 logic, contextual filters and view modes', () => {
    render(<ViewBuilderOptions logic="ET" setLogic={vi.fn()} contextual={[]} setContextual={vi.fn()} mode="card" setMode={vi.fn()} pageSize="20" setPageSize={vi.fn()} page={0} setPage={vi.fn()} />);
    expect(screen.getByText('ET')).toBeTruthy(); expect(screen.getByText('OU')).toBeTruthy(); expect(screen.getByText('Exclure courant')).toBeTruthy(); expect(screen.getByText('slot_template')).toBeTruthy(); expect(screen.getByText('Page suivante')).toBeTruthy();
  });
  it('provides AND/OR and contextual filters for visual query nodes', () => {
    render(<VisualQueryControls node={{ id: 'list', type: 'VisualQueryList' }} entities={['article']} fields={['title']} onChange={vi.fn()} />);
    expect(screen.getAllByText('ET').length).toBeGreaterThan(0); expect(screen.getByText('OU')).toBeTruthy(); expect(screen.getByText('Même taxonomie')).toBeTruthy();
  });
  it('toggles exposed visitor filter fields', () => {
    const onChange = vi.fn();
    render(<VisualQueryControls node={{ id: 'list', type: 'VisualQueryList', props: { exposedFilters: [] } }} entities={['article']} fields={['title']} onChange={onChange} />);
    expect(screen.getByText('Filtres exposés au visiteur')).toBeTruthy();
    fireEvent.click(screen.getAllByRole('button', { name: 'title' })[0]);
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ props: expect.objectContaining({ exposedFilters: ['title'] }) }));
  });
  it('paginates backend-resolved query cards and filters exposed taxonomy pills', () => {
    const tree: CanvasNode[] = [{ id: 'carousel', type: 'HorizontalCarousel', props: { columns: 1 }, slots: { items: [{ id: 'query', type: 'VisualQueryList', loopItems: [{ id: 'p', category: 'Places' }, { id: 'a', category: 'Articles' }], slots: { items: [{ id: 'p-card', type: 'ContentCard', resolvedProps: { title: 'Place bound', summary: 'Résumé lieu' } }, { id: 'a-card', type: 'ContentCard', resolvedProps: { title: 'Article bound', summary: 'Résumé article' } }] } }] } }];
    render(<CanvasRenderer nodes={tree} />);
    expect(screen.getByText('Place bound')).toBeTruthy(); expect(screen.getByText('Résumé lieu')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Suivant' })); expect(screen.getByText('Article bound')).toBeTruthy();
    fireEvent.click(screen.getByText('Places')); expect(screen.getByText('Place bound')).toBeTruthy(); expect(screen.queryByText('Article bound')).toBeNull();
  });
  it('filters resolved query cards by configured exposedFilters field', () => {
    const query: CanvasNode = { id: 'list', type: 'VisualQueryList', props: { exposedFilters: ['topic'] }, loopItems: [{ topic: 'Guides' }, { topic: 'News' }], slots: { items: [{ id: 'g', type: 'ContentCard', resolvedProps: { title: 'Guide card' } }, { id: 'n', type: 'ContentCard', resolvedProps: { title: 'News card' } }] } };
    render(<CanvasRenderer nodes={[query]} />);
    fireEvent.click(screen.getByRole('button', { name: 'Guides' }));
    expect(screen.getByText('Guide card')).toBeTruthy(); expect(screen.queryByText('News card')).toBeNull();
  });
  it('toggles mobile preview and opens the DAM picker from a ContentCard', () => {
    render(<CanvasEditor siteSlug="demo" initial={[{ id: 'card', type: 'ContentCard', props: { title: 'Preview card' } }]} contracts={[]} fields={[]} onSave={vi.fn(async () => {})} />);
    fireEvent.click(screen.getByRole('button', { name: 'Mobile' }));
    expect(screen.getByText('Preview card').closest('[style*="max-width"]')?.getAttribute('style')).toContain('390px');
    fireEvent.click(screen.getByRole('button', { name: 'ContentCard' }));
    fireEvent.click(screen.getByRole('button', { name: 'Choisir une image (DAM)' }));
    expect(screen.getByText('DAM modal opened')).toBeTruthy();
  });
  it('calls the recipe apply endpoint', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ applied: true, recipeId: 'blog-carousel', homePageId: 'home' }) });
    vi.stubGlobal('fetch', fetchMock);
    await expect(cmsCanvas.applyRecipe('demo', 'blog-carousel')).resolves.toMatchObject({ applied: true, homePageId: 'home' });
    expect(fetchMock.mock.calls[0][0]).toContain('/api/v1/admin/sites/demo/recipes/blog-carousel/apply'); vi.unstubAllGlobals();
  });
  it('selects terms from the vocabulary matching taxonomyUid', async () => {
    const fetchMock = vi.fn(async (url: string) => ({ ok: true, json: async () => url.includes('/vocabularies') || url.endsWith('/taxonomies') ? { items: [{ id: 'first', uid: 'other', name: 'Other' }, { id: 'chosen', uid: 'wanted', name: 'Wanted' }] } : { items: [{ id: 'term-id', slug: 'chosen-term', name: 'Chosen term' }] } }));
    vi.stubGlobal('fetch', fetchMock); const changed = vi.fn();
    render(<DocFieldInput siteSlug="tax-test" field={{ name: 'topics', label: 'Topics', fieldType: 'taxonomy', required: false, uiHints: { taxonomyUid: 'wanted' } }} value={[]} onChange={changed} />);
    fireEvent.click(await screen.findByText('Chosen term')); expect(fetchMock.mock.calls.some(([url]) => url.includes('/taxonomies/chosen/terms'))).toBe(true);
    await waitFor(() => expect(changed).toHaveBeenCalledWith(['chosen-term'])); vi.unstubAllGlobals();
  });
  it('renders carousel navigation and visual query loop items', () => {
    const tree: CanvasNode[] = [{ id: 'carousel', type: 'HorizontalCarousel', props: { columns: 2 }, slots: { items: [{ id: 'query', type: 'VisualQueryList', slots: { itemTemplate: [{ id: 'card', type: 'ContentCard' }] } }] } }];
    render(<CanvasRenderer nodes={tree} data={[{ id: '1', title: 'Article Un' }, { id: '2', title: 'Article Deux' }]} />);
    expect(screen.getByRole('button', { name: 'Suivant' })).toBeTruthy(); expect(screen.getByText('Article Un')).toBeTruthy();
  });
});
