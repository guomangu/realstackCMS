import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import * as ImagePicker from 'expo-image-picker';
import { readVisitorJwt } from '../src/cms/api/cms-social-interactions-client';
import { cmsSocialStories, type SocialStory } from '../src/cms/api/cms-social-stories-client';
import { SocialStoryTray } from '../src/cms/renderer/social-story-tray';

vi.mock('expo-image-picker', () => ({ launchImageLibraryAsync: vi.fn() }));
vi.mock('expo-router', () => ({ Link: ({ children }: { children: React.ReactElement }) => children }));
vi.mock('@/cms/api/cms-social-interactions-client', () => ({ readVisitorJwt: vi.fn(), VISITOR_SESSION_CHANGED_EVENT: 'rs:visitor-session-changed' }));
vi.mock('@/cms/api/cms-social-stories-client', () => ({ cmsSocialStories: { list: vi.fn(), create: vi.fn(), markSeen: vi.fn(), remove: vi.fn() } }));
const story: SocialStory = { id: 's1', author: 'alice', authorId: 'u1', media: '/photo', createdAt: '2026-01-01', expiresAt: '2026-01-02', seenByMe: false, isOwn: true };
const file = new File(['photo'], 'story.png', { type: 'image/png' });
const asset = { uri: 'blob:story', file, fileName: 'story.png', fileSize: 5, mimeType: 'image/png' } as ImagePicker.ImagePickerAsset;
beforeEach(() => {
  vi.clearAllMocks(); vi.mocked(readVisitorJwt).mockReturnValue('visitor-jwt');
  vi.mocked(cmsSocialStories.list).mockResolvedValue({ items: [] });
  vi.mocked(cmsSocialStories.create).mockResolvedValue({ story });
  vi.mocked(ImagePicker.launchImageLibraryAsync).mockResolvedValue({ canceled: false, assets: [asset] });
});
afterEach(cleanup);
describe('social story composer', () => {
  it('publishes the selected photo once, shows progress and refreshes the tray', async () => {
    let finish!: (value: { story: SocialStory }) => void;
    vi.mocked(cmsSocialStories.create).mockReturnValue(new Promise(resolve => { finish = resolve; }));
    render(<SocialStoryTray siteSlug="photos"/>);
    await screen.findByRole('button', { name: 'Ajouter une story photo' });
    fireEvent.click(screen.getByRole('button', { name: 'Ajouter une story photo' }));
    await screen.findByRole('img', { name: 'Aperçu de la photo sélectionnée' });
    fireEvent.change(screen.getByLabelText('Légende de la story'), { target: { value: 'Belle journée' } });
    fireEvent.click(screen.getByRole('button', { name: 'Publier la story' }));
    await screen.findByRole('button', { name: 'Publication…' });
    fireEvent.click(screen.getByRole('button', { name: 'Publication…' }));
    expect(cmsSocialStories.create).toHaveBeenCalledTimes(1);
    expect(cmsSocialStories.create).toHaveBeenCalledWith('photos', 'visitor-jwt', file, 'Belle journée');
    finish({ story });
    expect(await screen.findByText('Story publiée. Elle expirera dans 24 heures.')).toBeTruthy();
    await waitFor(() => expect(cmsSocialStories.list).toHaveBeenCalledTimes(2));
  });
  it('keeps picker cancellation and draft cancellation from uploading', async () => {
    vi.mocked(ImagePicker.launchImageLibraryAsync).mockResolvedValueOnce({ canceled: true, assets: null });
    render(<SocialStoryTray siteSlug="photos"/>);
    await screen.findByRole('button', { name: 'Ajouter une story photo' });
    fireEvent.click(screen.getByRole('button', { name: 'Ajouter une story photo' }));
    expect(screen.queryByRole('img', { name: 'Aperçu de la photo sélectionnée' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Ajouter une story photo' }));
    await screen.findByRole('img', { name: 'Aperçu de la photo sélectionnée' });
    fireEvent.click(screen.getByRole('button', { name: 'Annuler' }));
    expect(screen.queryByRole('img', { name: 'Aperçu de la photo sélectionnée' })).toBeNull();
    expect(cmsSocialStories.create).not.toHaveBeenCalled();
  });
  it('reports a rejected upload accessibly and permits a retry', async () => {
    vi.mocked(cmsSocialStories.create).mockRejectedValueOnce(new Error('Photo refusée.'));
    render(<SocialStoryTray siteSlug="photos"/>);
    await screen.findByRole('button', { name: 'Ajouter une story photo' });
    fireEvent.click(screen.getByRole('button', { name: 'Ajouter une story photo' }));
    await screen.findByRole('img', { name: 'Aperçu de la photo sélectionnée' });
    fireEvent.click(screen.getByRole('button', { name: 'Publier la story' }));
    expect((await screen.findByRole('alert')).textContent).toContain('Photo refusée.');
    await waitFor(() => expect((screen.getByRole('button', { name: 'Publier la story' }) as HTMLButtonElement).disabled).toBe(false));
    fireEvent.click(screen.getByRole('button', { name: 'Publier la story' }));
    expect(await screen.findByText('Story publiée. Elle expirera dans 24 heures.')).toBeTruthy();
  });
});
