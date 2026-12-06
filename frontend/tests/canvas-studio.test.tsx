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
  it('renders carousel navigation and visual query loop items', () => {
    const tree: CanvasNode[] = [{ id: 'carousel', type: 'HorizontalCarousel', props: { columns: 2 }, slots: { items: [{ id: 'query', type: 'VisualQueryList', slots: { itemTemplate: [{ id: 'card', type: 'ContentCard' }] } }] } }];
    render(<CanvasRenderer nodes={tree} data={[{ id: '1', title: 'Article Un' }, { id: '2', title: 'Article Deux' }]} />);
    expect(screen.getByRole('button', { name: 'Suivant' })).toBeTruthy(); expect(screen.getByText('Article Un')).toBeTruthy();
  });
});
