import { afterEach, describe, expect, it, vi } from 'vitest';
import { useState } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { NodeTree } from '../src/cms/studio/canvas/node-tree';
import { PropsInspector } from '../src/cms/studio/canvas/props-inspector';
import { CANVAS_COMPONENTS } from '../src/cms/studio/canvas/catalog';
import { CanvasRenderer } from '../src/cms/renderer/canvas-renderer';
import { ViewBuilderOptions } from '../src/cms/studio/view-builder-options';
import { VisualQueryControls } from '../src/cms/studio/canvas/visual-query-controls';
import type { CanvasNode } from '../src/cms/types-canvas';
import { cmsCanvas } from '../src/cms/api/cms-canvas-client';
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
  it('paginates backend-resolved query cards and filters exposed taxonomy pills', () => {
    const tree: CanvasNode[] = [{ id: 'carousel', type: 'HorizontalCarousel', props: { columns: 1 }, slots: { items: [{ id: 'query', type: 'VisualQueryList', loopItems: [{ id: 'p', category: 'Places' }, { id: 'a', category: 'Articles' }], slots: { items: [{ id: 'p-card', type: 'ContentCard', resolvedProps: { title: 'Place bound', summary: 'Résumé lieu' } }, { id: 'a-card', type: 'ContentCard', resolvedProps: { title: 'Article bound', summary: 'Résumé article' } }] } }] } }];
    render(<CanvasRenderer nodes={tree} />);
    expect(screen.getByText('Place bound')).toBeTruthy(); expect(screen.getByText('Résumé lieu')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Suivant' })); expect(screen.getByText('Article bound')).toBeTruthy();
    fireEvent.click(screen.getByText('Places')); expect(screen.getByText('Place bound')).toBeTruthy(); expect(screen.queryByText('Article bound')).toBeNull();
  });
  it('calls the recipe apply endpoint', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ applied: true, recipeId: 'blog-carousel', homePageId: 'home' }) });
    vi.stubGlobal('fetch', fetchMock);
    await expect(cmsCanvas.applyRecipe('demo', 'blog-carousel')).resolves.toMatchObject({ applied: true, homePageId: 'home' });
    expect(fetchMock.mock.calls[0][0]).toContain('/api/v1/admin/sites/demo/recipes/blog-carousel/apply'); vi.unstubAllGlobals();
  });
  it('renders carousel navigation and visual query loop items', () => {
    const tree: CanvasNode[] = [{ id: 'carousel', type: 'HorizontalCarousel', props: { columns: 2 }, slots: { items: [{ id: 'query', type: 'VisualQueryList', slots: { itemTemplate: [{ id: 'card', type: 'ContentCard' }] } }] } }];
    render(<CanvasRenderer nodes={tree} data={[{ id: '1', title: 'Article Un' }, { id: '2', title: 'Article Deux' }]} />);
    expect(screen.getByRole('button', { name: 'Suivant' })).toBeTruthy(); expect(screen.getByText('Article Un')).toBeTruthy();
  });
});
