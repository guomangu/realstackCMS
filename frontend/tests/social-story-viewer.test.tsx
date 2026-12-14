import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { API_BASE_URL } from '../src/lib/config';
import { cmsSocialStories, type SocialStory } from '../src/cms/api/cms-social-stories-client';
import { SocialStoryViewer } from '../src/cms/renderer/social-story-viewer';

vi.mock('react-native', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react-native')>();
  return { ...actual, Image: ({ source, accessibilityLabel, onError }: { source: { uri: string }; accessibilityLabel: string; onError: () => void }) => <img src={source.uri} alt={accessibilityLabel} onError={onError}/> };
});
vi.mock('../src/cms/api/cms-social-stories-client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../src/cms/api/cms-social-stories-client')>();
  return { ...actual, cmsSocialStories: { ...actual.cmsSocialStories, markSeen: vi.fn().mockResolvedValue({ seenByMe: true }) } };
});
afterEach(() => { cleanup(); vi.useRealTimers(); });

const story: SocialStory = { id: 'story-1', author: 'alice', authorId: 'user-1', media: '/api/v1/public/photos/social/stories/story-1/media?sig=signed', createdAt: '2026-01-01', expiresAt: new Date(Date.now() + 60 * 60_000).toISOString(), seenByMe: false, isOwn: false, altText: 'Photo temporaire' };

describe('social story viewer media', () => {
  it('uses the signed story-scoped URL and closes with a message after media expiry', () => {
    const onClose = vi.fn();
    render(<SocialStoryViewer siteSlug="photos" jwt="visitor" stories={[story]} index={0} onIndex={vi.fn()} onClose={onClose} onDeleted={vi.fn()}/>);
    const image = screen.getByRole('img', { name: 'Photo temporaire' });
    expect(image.getAttribute('src')).toBe(`${API_BASE_URL}/api/v1/public/photos/social/stories/story-1/media?sig=signed`);
    expect(image.getAttribute('src')).not.toContain('/api/v1/media/');
    fireEvent.error(image);
    expect(screen.getByRole('alert').textContent).toContain('n’est plus disponible');
    fireEvent.click(screen.getByRole('button', { name: 'Fermer la story expirée' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
  it('closes an already-open viewer at expiry even when the viewer is paused', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-01T00:00:00Z'));
    const expiring = { ...story, expiresAt: new Date(Date.now() + 1_000).toISOString() }, onClose = vi.fn();
    render(<SocialStoryViewer siteSlug="photos" jwt="visitor" stories={[expiring]} index={0} onIndex={vi.fn()} onClose={onClose} onDeleted={vi.fn()}/>);
    fireEvent.click(screen.getByRole('button', { name: 'Mettre en pause la lecture automatique' }));
    act(() => vi.advanceTimersByTime(1_000));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
