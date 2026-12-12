import { describe, expect, it } from 'vitest';
import { API_BASE_URL } from '../src/lib/config';
import { publicMediaUrl } from '../src/cms/renderer/public-media-url';
import { docEditFieldTab, docEditTabs } from '../src/cms/studio/doc-edit-field-tabs';

describe('public media and editor mappings', () => {
  it('resolves relative media paths against the API and preserves absolute URLs', () => {
    expect(publicMediaUrl('/api/v1/media/expo-logo.png')).toBe(`${API_BASE_URL}/api/v1/media/expo-logo.png`);
    expect(publicMediaUrl('api/v1/media/expo-logo.png')).toBe(`${API_BASE_URL}/api/v1/media/expo-logo.png`);
    expect(publicMediaUrl('https://cdn.example.test/expo-logo.png')).toBe('https://cdn.example.test/expo-logo.png');
    expect(publicMediaUrl({ id: 'media-uuid', url: '/api/v1/media/expo-logo.png' })).toBe(`${API_BASE_URL}/api/v1/media/expo-logo.png`);
  });

  it('keeps entity fields visible in their configured editor tabs', () => {
    const media = { name: 'media', label: 'Image', fieldType: 'media', required: false, uiHints: { __craft: { tabName: 'Images' } } };
    expect(docEditFieldTab(media)).toBe('Images');
    expect(docEditTabs([media])).toContain('Images');
    expect(docEditFieldTab({ ...media, uiHints: undefined })).toBe('Contenu');
  });
});
