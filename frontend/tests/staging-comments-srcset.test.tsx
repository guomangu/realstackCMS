import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import React from 'react';
const commentApi = vi.hoisted(() => {
  const state = { items: [] as { id: string; authorName: string; body: string; resolved: boolean }[] };
  return {
    state,
    comments: vi.fn(async () => ({ items: state.items })),
    addComment: vi.fn(async (_site: string, _document: string, input: { fieldName: string; body: string; mentions: string[] }) => {
      state.items.push({ id: 'comment-1', authorName: 'Ada', body: input.body, resolved: false });
      return {};
    }),
    resolveComment: vi.fn(async (_site: string, _document: string, id: string) => {
      state.items = state.items.map(item => item.id === id ? { ...item, resolved: true } : item);
      return {};
    }),
  };
});
vi.mock('@/cms/studio/use-studio-site-slug', () => ({ useStudioSiteSlug: () => 'demo' }));
vi.mock('@/cms/studio/screen-shell', () => ({ ScreenShell: ({ children }: { children: React.ReactNode }) => <>{children}</> }));
vi.mock('@/cms/hooks/use-cms-query', () => ({ useCmsQuery: () => ({ data: { items: [{ id: 'draft-1', environment: 'draft' }, { id: 'staging-1', environment: 'staging' }] }, reload: vi.fn() }) }));
vi.mock('@/cms/api/cms-headless-collab-client', () => ({ cmsHeadlessCollab: { staging: vi.fn(), diff: vi.fn(), promote: vi.fn().mockResolvedValue({}), comments: commentApi.comments, addComment: commentApi.addComment, resolveComment: commentApi.resolveComment } }));
import StagingScreen from '../src/app/studio/[siteSlug]/staging';
import { FieldCommentsDrawer } from '../src/cms/studio/field-comments-drawer';
import { FocalSrcsetPreview } from '../src/cms/renderer/focal-srcset-preview';
afterEach(cleanup);
beforeEach(() => {
  commentApi.state.items = [];
  commentApi.comments.mockClear();
  commentApi.addComment.mockClear();
  commentApi.resolveComment.mockClear();
});
describe('staging, field comments and srcset', () => {
  it('promotes an environment with immediate feedback', async () => {
    render(<StagingScreen />);
    fireEvent.click(screen.getAllByText('Promote latest')[1]);
    await waitFor(() => expect(screen.getByText('staging promoted')).toBeTruthy());
  });
  it('supports field comments with mentions and responsive focal URLs', async () => {
    render(<><FieldCommentsDrawer siteSlug="demo" documentId="d1" field="title"/><FocalSrcsetPreview url="/media/a.jpg" focalX={.3} focalY={.7}/></>);
    fireEvent.click(screen.getByText(/Comments/));
    fireEvent.change(screen.getByLabelText('Comment on title'), { target: { value: 'Hi @editor' } });
    expect(screen.getByText(/w=320/)).toBeTruthy();
    await waitFor(() => expect(screen.getByText(/focal=0.3,0.7/)).toBeTruthy());
  });
  it('exposes comment actions as buttons and updates the unresolved count', async () => {
    render(<FieldCommentsDrawer siteSlug="demo" documentId="d1" field="title"/>);
    fireEvent.click(await screen.findByRole('button', { name: 'Comments · 0' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Comment on title' }), { target: { value: 'Review @editor' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add comment' }));
    await waitFor(() => expect(commentApi.addComment).toHaveBeenCalledWith('demo', 'd1', { fieldName: 'title', body: 'Review @editor', mentions: ['editor'] }));
    expect(await screen.findByText('Ada: Review @editor')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Comments · 1' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Resolve' }));
    await waitFor(() => expect(commentApi.resolveComment).toHaveBeenCalledWith('demo', 'd1', 'comment-1'));
    expect(await screen.findByText('Resolved')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Comments · 0' })).toBeTruthy();
  });
});
