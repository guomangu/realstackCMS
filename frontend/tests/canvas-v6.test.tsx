import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
vi.hoisted(() => { Object.assign(globalThis, { __DEV__: false }); });
vi.mock('expo-router', () => ({ Link: ({ href, children }: { href: string; children: React.ReactElement }) => React.cloneElement(children as React.ReactElement<Record<string, unknown>>, { href }), useRouter: () => ({ push: vi.fn() }) }));
const api = vi.hoisted(() => ({ generate: vi.fn(), preview: vi.fn(), validate: vi.fn(), savePattern: vi.fn() }));
vi.mock('@/cms/api/cms-canvas-client', () => ({ cmsCanvas: { generateCanvas: api.generate, preview: api.preview, validate: api.validate, savePattern: api.savePattern } }));
vi.mock('../src/cms/studio/media-picker-modal', () => ({ MediaPickerModal: () => null }));
import { cloneCanvasNode, SECTION_PRESETS } from '../src/cms/studio/canvas/tree-ops';
import { CanvasPalette } from '../src/cms/studio/canvas/palette';
import { CanvasEditor } from '../src/cms/studio/canvas/canvas-editor';
import type { CanvasNode } from '../src/cms/types-canvas';
afterEach(() => cleanup());
describe('Canvas v6 authoring tools', () => {
  it('deep clones nested slots with fresh IDs', () => {
    const source: CanvasNode = { id: 'root', type: 'Grid', children: [{ id: 'child', type: 'Stack' }], slots: { items: [{ id: 'slot-child', type: 'ContentCard' }] } };
    const clone = cloneCanvasNode(source);
    expect(clone.id).not.toBe(source.id); expect(clone.children?.[0].id).not.toBe(source.children?.[0].id); expect(clone.slots?.items[0].id).not.toBe(source.slots?.items[0].id);
  });
  it('adds cloned one-click section presets from the palette', () => {
    const add = vi.fn(); render(<CanvasPalette add={add} />);
    fireEvent.click(screen.getByRole('button', { name: '+ Section Hero + CTA' }));
    expect(add).toHaveBeenCalledWith(expect.objectContaining({ type: 'Stack' }));
    expect((add.mock.calls[0][0] as CanvasNode).id).not.toBe(SECTION_PRESETS[0].node.id);
  });
  it('undoes tree mutations and appends AI generated sections', async () => {
    api.generate.mockResolvedValue({ tree: [{ id: 'ai-section', type: 'HeadingText' }] });
    render(<CanvasEditor siteSlug="demo" initial={[]} contracts={[]} fields={[]} onSave={async () => {}} />);
    fireEvent.click(screen.getByRole('button', { name: '+ Ajouter une section' })); expect(screen.getByRole('button', { name: 'Slot' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Annuler' })); expect(screen.queryByRole('button', { name: 'Slot' })).toBeNull();
    fireEvent.change(screen.getByRole('textbox', { name: 'Décrire la section IA' }), { target: { value: 'Testimonials' } });
    fireEvent.click(screen.getByRole('button', { name: 'Générer une section IA' }));
    await waitFor(() => expect(api.generate).toHaveBeenCalledWith('demo', { prompt: 'Testimonials', entityUid: undefined }));
    expect(await screen.findByRole('button', { name: 'HeadingText' })).toBeTruthy();
  });
});
