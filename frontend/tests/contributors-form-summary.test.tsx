import { fireEvent, render, waitFor } from '@testing-library/react';
import { vi, describe, it, expect } from 'vitest';
import type { ReactNode } from 'react';
import React from 'react';
import { ContributorsGridWidget } from '@/cms/renderer/contributors-grid-widget';
import { FormEmbedWidget } from '@/cms/studio/forms/form-embed-widget';

vi.mock('@/hooks/use-theme', () => ({ useTheme: () => ({ surface: '#fff', border: '#ccc' }) }));
vi.mock('react-native', () => ({ View: (props: { children: ReactNode; testID?: string }) => React.createElement('div', { 'data-testid': props.testID }, props.children), Platform: { OS: 'web' }, StyleSheet: { flatten: (value: unknown) => value } }));
vi.mock('expo-router', () => ({ Link: ({ children, href }: { children: ReactNode; href: string }) => <a href={href}>{children}</a>, useLocalSearchParams: () => ({}) }));
vi.mock('@/components/themed-text', () => ({ ThemedText: ({ children }: { children: ReactNode }) => <span>{children}</span> }));
vi.mock('@/cms/studio/studio-btn', () => ({ StudioBtn: ({ children, onPress }: { children: ReactNode; onPress?: () => void }) => <button onClick={onPress}>{children}</button> }));
vi.mock('@/cms/studio/form-field', () => ({ FormField: () => <input /> }));
vi.mock('@/cms/studio/choice-row', () => ({ ChoiceRow: () => <div /> }));
vi.mock('@/cms/api/cms-community-client', () => ({ cmsCommunity: { contributors: vi.fn().mockResolvedValue({ items: [{ id: '1', handle: 'ada', displayName: 'Ada', postCount: 3, wikiCount: 2, totalLikes: 9 }] }) } }));
vi.mock('@/cms/api/cms-forms-client', async importOriginal => ({ ...(await importOriginal<typeof import('@/cms/api/cms-forms-client')>()), cmsForms: { getPublic: vi.fn().mockResolvedValue({ fields: [{ name: 'name', label: 'Nom', type: 'text' }], steps: [] }), submitPublic: vi.fn().mockResolvedValue({ id: '42', status: 'pending', moderationStatus: 'pending' }), updateSubmissionPublic: vi.fn() } }));

describe('contributor and form summaries', () => {
 it('renders contributor links and counts', async () => {
  const screen = render(<ContributorsGridWidget siteSlug="demo" />);
  expect(await screen.findByText('@Ada')).toBeTruthy();
  expect(screen.getByText('3 articles · 2 wiki')).toBeTruthy();
  expect(screen.getByText('♥ 9')).toBeTruthy();
  expect(screen.getByRole('link').getAttribute('href')).toBe('/s/demo/membre/ada');
 });
 it('shows a submission summary after submit', async () => {
  const screen = render(<FormEmbedWidget siteSlug="demo" formUid="feedback" />);
  await waitFor(() => expect(screen.getByText('Envoyer')).toBeTruthy());
  fireEvent.click(screen.getByText('Envoyer'));
  expect(await screen.findByTestId('form-submission-summary')).toBeTruthy();
  expect(screen.getByText('Référence #42')).toBeTruthy();
  expect(screen.getByText('En attente')).toBeTruthy();
 });
});
