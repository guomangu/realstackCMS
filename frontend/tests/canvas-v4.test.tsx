import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
vi.hoisted(() => { Object.assign(globalThis, { __DEV__: false }); });
vi.mock('@/cms/studio/screen-shell', () => ({ ScreenShell: ({ children }: { children: React.ReactNode }) => <>{children}</> }));
vi.mock('expo-router/head', () => ({ default: () => null }));
vi.mock('expo-router', () => ({ Link: ({ children }: { children: React.ReactElement }) => children, useLocalSearchParams: () => ({ siteSlug: 'demo' }) }));
vi.mock('@/cms/hooks/use-cms-query', () => ({ useCmsQuery: () => ({ data: { items: [{ type: 'custom/banner', uid: 'custom/banner', name: 'Test Component', kind: 'code', codeTemplate: 'return 1' }, { type: 'ui.heading_text', uid: 'ui.heading_text', name: 'Builtin' }] }, reload: vi.fn() }) }));
vi.mock('@/cms/api/cms-canvas-client', () => ({ cmsCanvas: { components: vi.fn(), saveComponent: vi.fn(), previewComponent: vi.fn(), deleteComponent: vi.fn() } }));
import { PropsInspector } from '../src/cms/studio/canvas/props-inspector';
import { CanvasRenderer } from '../src/cms/renderer/canvas-renderer';
import CodeComponentsScreen from '../src/app/studio/[siteSlug]/code-components';
import type { CanvasNode } from '../src/cms/types-canvas';
afterEach(() => cleanup());
describe('Canvas v4 layout and components', () => {
  it('updates Stack gap and alignment from pills', () => {
    const change = vi.fn(); render(<PropsInspector node={{ id: 'stack', type: 'Stack', props: { gap: 8, align: 'flex-start' } }} onChange={change} />);
    fireEvent.click(screen.getByRole('button', { name: '16' })); expect(change).toHaveBeenLastCalledWith(expect.objectContaining({ props: expect.objectContaining({ gap: 16 }) }));
    fireEvent.click(screen.getByRole('button', { name: 'Centré' })); expect(change).toHaveBeenLastCalledWith(expect.objectContaining({ props: expect.objectContaining({ align: 'center' }) }));
  });
  it('applies clamped spacing, padding and alignment to container styles', () => {
    const tree: CanvasNode[] = [{ id: 'stack', type: 'Stack', props: { gap: 16, padding: 24, align: 'center' }, children: [{ id: 'heading', type: 'HeadingText', props: { title: 'Child' } }] }];
    const { container } = render(<CanvasRenderer nodes={tree} />);
    const style = container.querySelector('[style*="align-items: center"]')?.getAttribute('style') ?? '';
    expect(style).toContain('gap: 16px'); expect(style).toContain('padding: 24px');
  });
  it('lists saved custom code components without builtins', () => {
    render(<CodeComponentsScreen />);
    expect(screen.getByRole('button', { name: 'Test Component' })).toBeTruthy();
    expect(screen.queryByText('Builtin')).toBeNull();
  });
});
