import React, { type ReactNode } from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react';
import { vi, describe, it, expect } from 'vitest';
import { ModerationQueuePanel } from '@/cms/studio/forms/moderation-queue-panel';

const api = vi.hoisted(() => ({ listAllSubmissions: vi.fn(), bulkModerateSubmissions: vi.fn(), moderateSubmission: vi.fn() }));
vi.mock('@/cms/api/cms-forms-client', () => ({ cmsForms: api }));
vi.mock('@/components/themed-text', () => ({ ThemedText: (p: { children: ReactNode }) => <span>{p.children}</span> }));
vi.mock('@/cms/studio/studio-btn', () => ({ StudioBtn: (p: { children: ReactNode; onPress?: () => void }) => <button onClick={p.onPress}>{p.children}</button> }));
vi.mock('@/cms/studio/form-field', () => ({ FormField: (p: { label: string; value: string; onChangeText: (value: string) => void }) => <label>{p.label}<input aria-label={p.label} value={p.value} onChange={event => p.onChangeText(event.currentTarget.value)} /></label> }));
vi.mock('react-native', () => ({ View: (p: { children: ReactNode }) => <div>{p.children}</div> }));

describe('global moderation search and bulk actions', () => {
 it('reloads by query and bulk approves selected submissions', async () => {
  api.listAllSubmissions.mockResolvedValue({ items: [{ id: 's1', formUid: 'contact', formName: 'Contact', data: { email: 'a@b.test' } }] });
  api.bulkModerateSubmissions.mockResolvedValue({ updatedCount: 1 });
  const screen = render(<ModerationQueuePanel siteSlug="demo" />);
  const search = await screen.findByLabelText('Rechercher dans la file');
  fireEvent.change(search, { target: { value: 'contact' } });
  await waitFor(() => expect(api.listAllSubmissions).toHaveBeenLastCalledWith('demo', 'pending', undefined, { q: 'contact' }));
  fireEvent.click(screen.getByText('Tout sélectionner'));
  fireEvent.click(screen.getByText('Approuver la sélection'));
  await waitFor(() => expect(api.bulkModerateSubmissions).toHaveBeenCalledWith('demo', ['s1'], 'published'));
 });
});
