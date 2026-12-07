import React, { type ReactNode } from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react';
import { vi, describe, it, expect } from 'vitest';
import { DocNeighborsWidget } from '@/cms/renderer/doc-neighbors-widget';
import { FormBuilder } from '@/cms/studio/forms/form-builder';

const api = vi.hoisted(() => ({ neighbors: vi.fn() }));
const form = { id: 'f1', siteId: 'site', uid: 'contact', name: 'Contact', entityUid: null, fields: [{ name: 'email', label: 'Email', type: 'email' }], status: 'draft', createdAt: '' };
vi.mock('@/cms/api/cms-community-client', () => ({ cmsCommunity: api }));
vi.mock('@/hooks/use-theme', () => ({ useTheme: () => ({ surface: '#fff', border: '#ccc' }) }));
vi.mock('react-native', () => ({ View: (p: { children: ReactNode; testID?: string }) => React.createElement('div', { 'data-testid': p.testID }, p.children), Platform: { OS: 'web' }, StyleSheet: { flatten: (v: unknown) => v } }));
vi.mock('expo-router', () => ({ Link: (p: { children: ReactNode; href: string }) => <a href={p.href}>{p.children}</a>, useLocalSearchParams: () => ({}) }));
vi.mock('@/components/themed-text', () => ({ ThemedText: (p: { children: ReactNode }) => <span>{p.children}</span> }));
vi.mock('@/cms/studio/studio-btn', () => ({ StudioBtn: (p: { children: ReactNode; onPress?: () => void }) => <button onClick={p.onPress}>{p.children}</button> }));
vi.mock('@/cms/studio/form-field', () => ({ FormField: () => <input /> }));
vi.mock('@/cms/hooks/use-cms-query', () => ({ useCmsQuery: (_fn: unknown, key: string) => ({ data: key.includes('forms-builder') ? { items: [form] } : { items: [] }, reload: vi.fn() }) }));
vi.mock('@/cms/api/cms-forms-client', () => ({ cmsForms: { list: vi.fn(), create: vi.fn(), update: vi.fn(), duplicate: vi.fn(), remove: vi.fn(), reorder: vi.fn(), exportSchema: vi.fn(), importSchema: vi.fn() } }));
vi.mock('@/cms/api/cms-admin-client', () => ({ cmsAdmin: { listEntityTypes: vi.fn() } }));
vi.mock('@/cms/studio/forms/form-field-editor', () => ({ FormFieldEditor: () => null }));
vi.mock('@/cms/studio/forms/form-mapping-editor', () => ({ FormMappingEditor: () => null }));
vi.mock('@/cms/studio/forms/form-security-editor', () => ({ FormSecurityEditor: () => null }));
vi.mock('@/cms/studio/forms/form-submissions-panel', () => ({ FormSubmissionsPanel: () => null }));
vi.mock('@/cms/studio/forms/moderation-queue-panel', () => ({ ModerationQueuePanel: () => null }));
vi.mock('@/cms/studio/forms/form-embed-widget', () => ({ FormEmbedWidget: () => <span>Preview form</span> }));

describe('neighbors and interactive form preview', () => {
 it('renders previous and next links', async () => {
  api.neighbors.mockResolvedValue({ prev: { title: 'Avant', url: '/avant' }, next: { title: 'Après', url: '/apres' } });
  const screen = render(<DocNeighborsWidget siteSlug="demo" entityUid="posts" slug="current" />);
  expect(await screen.findByText('← Avant')).toBeTruthy();
  expect(screen.getByText('Après →')).toBeTruthy();
  expect(screen.getByRole('link', { name: '← Avant' }).getAttribute('href')).toBe('/s/demo/avant');
 });
 it('opens the studio preview for the active form', async () => {
  const screen = render(<FormBuilder siteSlug="demo" />);
  fireEvent.click(await screen.findByText('Contact • draft'));
  fireEvent.click(screen.getByText('Aperçu interactif'));
  await waitFor(() => expect(screen.getByTestId('form-studio-preview')).toBeTruthy());
  expect(screen.getByText('Preview form')).toBeTruthy();
 });
});
