import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
const api = vi.hoisted(() => ({ replace: vi.fn(), patch: vi.fn(), setFocal: vi.fn() }));
vi.mock('../src/cms/api/cms-media-client', () => ({ cmsMedia: api, resolveMediaUrl: (url: string) => url }));
vi.mock('../src/cms/studio/form-field', () => ({ FormField: () => null }));
vi.mock('../src/cms/renderer/focal-srcset-preview', () => ({ FocalSrcsetPreview: () => <div data-testid="focal-preview">Responsive focal preview</div> }));
vi.mock('../src/cms/studio/asset-image-editor-modal', () => ({ AssetImageEditorModal: () => null }));
import { cmsMedia, type CmsMediaItem } from '../src/cms/api/cms-media-client';
import { MediaDetailModal } from '../src/cms/studio/media-detail-modal';
const item: CmsMediaItem = { id: 'media-1', siteId: 'site-1', filename: 'photo.png', mimeType: 'image/png', sizeBytes: 12, storageKey: 'key', url: '/photo.png', width: 1, height: 1, focalX: .5, focalY: .5, blurhash: null, altText: '', variants: {} };
beforeEach(() => { api.replace.mockResolvedValue({}); });
afterEach(() => { cleanup(); vi.restoreAllMocks(); });
describe('media detail replacement', () => {
  it('keeps the preview scrollable and close actions outside the scroll area', () => {
    render(<MediaDetailModal siteSlug="demo" item={item} onClose={vi.fn()} onSaved={vi.fn()}/>);
    const scroll = screen.getByTestId('media-detail-scroll'), panel = screen.getByTestId('media-detail-panel');
    const preview = screen.getByTestId('focal-preview'), close = screen.getByRole('button', { name: 'Fermer' });
    expect(scroll.contains(preview)).toBe(true); expect(scroll.contains(close)).toBe(false); expect(panel.contains(close)).toBe(true);
  });
  it('attaches the picker before opening and removes it after selection', async () => {
    const file = new File(['image'], 'replacement.png', { type: 'image/png' });
    vi.spyOn(HTMLInputElement.prototype, 'click').mockImplementation(function (this: HTMLInputElement) { expect(this.isConnected).toBe(true); Object.defineProperty(this, 'files', { configurable: true, value: [file] }); fireEvent.change(this); });
    render(<MediaDetailModal siteSlug="demo" item={item} onClose={vi.fn()} onSaved={vi.fn()}/>);
    fireEvent.click(screen.getByRole('button', { name: 'Remplacer le fichier' }));
    await waitFor(() => expect(cmsMedia.replace).toHaveBeenCalledWith('demo', 'media-1', file));
    expect(document.querySelector('input[type="file"]')).toBeNull();
  });
  it('removes the attached picker when selection is cancelled', () => {
    vi.spyOn(HTMLInputElement.prototype, 'click').mockImplementation(function (this: HTMLInputElement) { expect(this.isConnected).toBe(true); this.dispatchEvent(new Event('cancel')); });
    render(<MediaDetailModal siteSlug="demo" item={item} onClose={vi.fn()} onSaved={vi.fn()}/>);
    fireEvent.click(screen.getByRole('button', { name: 'Remplacer le fichier' }));
    expect(document.querySelector('input[type="file"]')).toBeNull();
    expect(cmsMedia.replace).not.toHaveBeenCalled();
  });
});
