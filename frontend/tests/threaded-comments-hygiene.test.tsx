import React, { type ReactNode } from 'react';
import { render } from '@testing-library/react';
import { vi, describe, it, expect } from 'vitest';
import { COMMUNITY_WIDGETS, explicitPropsForType } from '@/cms/studio/canvas/community-catalog';
import { CommentThreadWidget } from '@/cms/renderer/comment-thread-widget';
import { FormEmbedWidget } from '@/cms/studio/forms/form-embed-widget';

const community = vi.hoisted(() => ({ commentsThread: vi.fn() }));
vi.mock('@/cms/api/cms-community-client', () => ({ cmsCommunity: community }));
vi.mock('@/cms/api/cms-forms-client', () => ({ cmsForms: { getPublic: vi.fn() } }));
vi.mock('@/cms/hooks/use-cms-query', () => ({ useCmsQuery: vi.fn() }));
vi.mock('@/hooks/use-theme', () => ({ useTheme: () => ({ surface: '#fff', border: '#ccc' }) }));
vi.mock('react-native', () => ({ View: (p: { children: ReactNode; testID?: string }) => React.createElement('div', { 'data-testid': p.testID }, p.children), Pressable: (p: { children: ReactNode; onPress?: () => void }) => <button onClick={p.onPress}>{p.children}</button>, Platform: { OS: 'web' }, StyleSheet: { flatten: (v: unknown) => v } }));
vi.mock('expo-router', () => ({ Link: (p: { children: ReactNode; href: string; asChild?: boolean }) => <a href={p.href}>{p.children}</a>, useLocalSearchParams: () => ({}) }));
vi.mock('@/components/themed-text', () => ({ ThemedText: (p: { children: ReactNode; testID?: string }) => <span data-testid={p.testID}>{p.children}</span> }));
vi.mock('@/cms/studio/studio-btn', () => ({ StudioBtn: (p: { children: ReactNode; onPress?: () => void }) => <button onClick={p.onPress}>{p.children}</button> }));
vi.mock('@/cms/studio/form-field', () => ({ FormField: () => <input /> }));
vi.mock('@/cms/studio/choice-row', () => ({ ChoiceRow: () => <div /> }));

describe('threaded comments and widget catalog hygiene', () => {
 it('centralizes all community widget definitions and explicit props', () => {
  expect(COMMUNITY_WIDGETS).toHaveLength(15);
  expect(COMMUNITY_WIDGETS.find(widget => widget.type === 'ui.comment_list')?.label).toBe('Commentaires');
  expect(explicitPropsForType('ui.comment_list')).toEqual(['entityUid', 'postSlug', 'title']);
  expect(explicitPropsForType('ui.doc_neighbors')).toEqual(['entityUid', 'slug', 'title']);
 });
 it('renders nested comment replies', async () => {
  community.commentsThread.mockResolvedValue({ items: [{ id: 'root', author: 'invalid handle', body: 'Root', replies: [{ id: 'reply', author: 'ada', body: 'Reply' }] }] });
  const screen = render(<CommentThreadWidget siteSlug="demo" />);
  expect(await screen.findByText('Reply')).toBeTruthy();
  expect(screen.getByTestId('comment-reply-list')).toBeTruthy();
 });
 it('shows the live repeater row counter', () => {
  const previewForm = { id: 'f', siteId: 's', uid: 'form', name: 'Form', entityUid: null, status: 'draft', createdAt: '', fields: [{ name: 'items', label: 'Items', type: 'repeater', minItems: 1, maxItems: 4 }] };
  const screen = render(<FormEmbedWidget siteSlug="demo" formUid="form" previewForm={previewForm} />);
  expect(screen.getByTestId('repeater-count').textContent).toBe('0 / 4 ligne · min 1');
 });
});
