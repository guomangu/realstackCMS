import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import React from 'react';
vi.mock('@/cms/studio/use-studio-site-slug', () => ({ useStudioSiteSlug: () => 'demo' }));
vi.mock('@/cms/studio/screen-shell', () => ({ ScreenShell: ({ children }: { children: React.ReactNode }) => <>{children}</> }));
vi.mock('@/cms/hooks/use-cms-query', () => ({ useCmsQuery: () => ({ data: { items: [{ id: 'draft-1', environment: 'draft' }, { id: 'staging-1', environment: 'staging' }] }, reload: vi.fn() }) }));
vi.mock('@/cms/api/cms-headless-collab-client', () => ({ cmsHeadlessCollab: { staging: vi.fn(), diff: vi.fn(), promote: vi.fn().mockResolvedValue({}), comments: vi.fn().mockResolvedValue({ items: [] }), addComment: vi.fn().mockResolvedValue({}), resolveComment: vi.fn().mockResolvedValue({}) } }));
import StagingScreen from '../src/app/studio/[siteSlug]/staging';
import { FieldCommentsDrawer } from '../src/cms/studio/field-comments-drawer';
import { FocalSrcsetPreview } from '../src/cms/renderer/focal-srcset-preview';
afterEach(cleanup);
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
});
