import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
vi.hoisted(() => { Object.assign(globalThis, { __DEV__: false }); });
vi.mock('expo-router', () => ({ Link: ({ href, children }: { href: string; children: React.ReactElement }) => React.cloneElement(children as React.ReactElement<Record<string, unknown>>, { href }) }));
const api = vi.hoisted(() => ({ replay: vi.fn(), replayAll: vi.fn(), remove: vi.fn(), diff: vi.fn() }));
vi.mock('@/cms/hooks/use-cms-query', () => ({ useCmsQuery: () => ({ data: { items: [{ id: 'dlq-1', webhook: 'News hook', target: '/articles', status: 'failed', attempts: 3, error: 'Timeout' }] }, loading: false, error: null, reload: vi.fn() }) }));
vi.mock('@/cms/api/cms-webhooks-client', () => ({ cmsWebhooks: { listDlq: vi.fn(), replayDlq: api.replay, replayAllDlq: api.replayAll, deleteDlq: api.remove } }));
vi.mock('@/cms/api/cms-ai-client', () => ({ cmsAi: { diffSnapshot: api.diff } }));
import { DlqPanel } from '../src/cms/studio/dlq-panel';
import { SnapshotDiffPreview } from '../src/cms/studio/snapshot-diff-preview';
import { PropsInspector } from '../src/cms/studio/canvas/props-inspector';
import { CanvasRenderer } from '../src/cms/renderer/canvas-renderer';
afterEach(() => cleanup());
describe('Canvas wave 8', () => {
  it('replays DLQ deliveries and previews snapshot diff counts', async () => {
    api.diff.mockResolvedValue({ snapshotId: 'snap-1', diff: { summary: { create: 1, update: 1, delete: 0 }, entries: [{ action: 'create', section: 'Article', uid: 'a1' }] } });
    render(<><DlqPanel siteSlug="demo" /><SnapshotDiffPreview snapshotId="snap-1" /></>);
    expect(screen.getByText('News hook')).toBeTruthy(); fireEvent.click(screen.getByRole('button', { name: 'Rejouer' }));
    await waitFor(() => expect(api.replay).toHaveBeenCalledWith('demo', 'dlq-1'));
    fireEvent.click(screen.getByRole('button', { name: 'Prévisualiser le diff' }));
    expect(await screen.findByText('Créés : 1 • Modifiés : 1 • Supprimés : 0')).toBeTruthy();
  });
  it('sets DAM presets and applies them while preserving image query parameters', () => {
    const onChange = vi.fn(); render(<PropsInspector node={{ id: 'media', type: 'MediaBanner' }} onChange={onChange} />);
    fireEvent.click(screen.getByRole('button', { name: 'Miniature' }));
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ props: expect.objectContaining({ mediaPreset: 'thumbnail' }) }));
    render(<CanvasRenderer nodes={[{ id: 'banner', type: 'MediaBanner', props: { image: 'https://cdn.test/photo.jpg?width=500', alt: 'Photo', mediaPreset: 'webp' } }]} />);
    expect(screen.getByRole('img', { name: 'Photo' }).getAttribute('src')).toBe('https://cdn.test/photo.jpg?width=500&preset=webp');
  });
});
