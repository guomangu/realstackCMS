import { describe, expect, it } from 'vitest';
import { publicMediaUrl } from '../src/cms/renderer/public-media-url';
import { docEditFieldTab, docEditTabs } from '../src/cms/studio/doc-edit-field-tabs';

describe('public media and editor mappings', () => {
  it('uses the hydrated media URL when an image binding contains a media UUID', () => {
    expect(publicMediaUrl('media-uuid', '/api/v1/media/expo-logo.png')).toBe('/api/v1/media/expo-logo.png');
    expect(publicMediaUrl({ id: 'media-uuid', url: '/api/v1/media/expo-logo.png' })).toBe('/api/v1/media/expo-logo.png');
  });

  it('keeps entity fields visible in their configured editor tabs', () => {
    const media = { name: 'media', label: 'Image', fieldType: 'media', required: false, uiHints: { __craft: { tabName: 'Images' } } };
    expect(docEditFieldTab(media)).toBe('Images');
    expect(docEditTabs([media])).toContain('Images');
    expect(docEditFieldTab({ ...media, uiHints: undefined })).toBe('Contenu');
  });
});
