import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
const mocks = vi.hoisted(() => ({ saveRegion: vi.fn(), auditLinks: vi.fn() }));
vi.hoisted(() => { Object.assign(globalThis, { __DEV__: false }); });
vi.mock('expo-router', () => ({ Link: ({ children }: { children: React.ReactElement }) => children, useLocalSearchParams: () => ({ siteSlug: 'demo' }) }));
vi.mock('@/cms/hooks/use-cms-query', () => ({ useCmsQuery: () => ({ data: null, reload: vi.fn() }) }));
vi.mock('@/cms/api/cms-canvas-client', () => ({ cmsCanvas: { saveRegion: mocks.saveRegion, preview: vi.fn(), validate: vi.fn(), savePattern: vi.fn(), generateCanvas: vi.fn() } }));
vi.mock('@/cms/api/cms-ai-client', () => ({ cmsAi: { auditLinks: mocks.auditLinks, capabilities: vi.fn(), llms: vi.fn().mockResolvedValue('AI guide') } }));
vi.mock('@/cms/studio/media-picker-modal', () => ({ MediaPickerModal: () => null }));
vi.mock('@/cms/studio/screen-shell', () => ({ ScreenShell: ({ children }: { children: React.ReactNode }) => <>{children}</> }));
vi.mock('@/cms/studio/token-create-panel', () => ({ TokenCreatePanel: () => null }));
vi.mock('@/cms/studio/snapshot-list', () => ({ SnapshotList: () => null }));
import { CanvasEditor } from '../src/cms/studio/canvas/canvas-editor';
import { RegionVisibility } from '../src/cms/studio/canvas/region-visibility';
import AiScreen from '../src/app/studio/[siteSlug]/ai';
import type { GlobalRegion } from '../src/cms/types-canvas';
afterEach(() => cleanup());
describe('Canvas v7', () => {
  it('undoes and redoes changes and previews tablet width', () => {
    const { container } = render(<CanvasEditor siteSlug="demo" initial={[]} contracts={[]} fields={[]} onSave={async () => {}} />);
    fireEvent.click(screen.getByRole('button', { name: '+ Ajouter une section' })); fireEvent.click(screen.getByRole('button', { name: 'Annuler' }));
    expect(screen.queryByRole('button', { name: 'Slot' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Rétablir' })); expect(screen.getByRole('button', { name: 'Slot' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Tablette' }));
    expect(container.querySelector('[style*="max-width: 768px"]')).toBeTruthy();
  });
  it('applies a global region visibility preset', async () => {
    const region: GlobalRegion = { id: 'header', name: 'En-tête', tree: [] };
    render(<RegionVisibility siteSlug="demo" region={region} />);
    fireEvent.click(screen.getByRole('button', { name: 'Accueil uniquement' })); fireEvent.click(screen.getByRole('button', { name: 'Appliquer visibilité' }));
    await waitFor(() => expect(mocks.saveRegion).toHaveBeenCalledWith('demo', 'header', { tree: [], visibilityRules: { includePaths: ['/'] } }));
  });
  it('runs the site link audit and displays counts', async () => {
    mocks.auditLinks.mockResolvedValue({ checkedCount: 18, brokenCount: 2, issues: [] }); render(<AiScreen />);
    fireEvent.click(screen.getByRole('button', { name: 'Auditer les liens du site' }));
    expect(await screen.findByText('18 liens vérifiés • 2 liens brisés')).toBeTruthy();
  });
});
