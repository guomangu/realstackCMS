import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import React from 'react';
vi.mock('@/cms/studio/use-studio-site-slug', () => ({ useStudioSiteSlug: () => 'demo' }));
vi.mock('@/cms/studio/screen-shell', () => ({ ScreenShell: ({ children }: { children: React.ReactNode }) => <>{children}</> }));
vi.mock('@/cms/hooks/use-cms-query', () => ({ useCmsQuery: () => ({ data: { items: [{ id: 'q1', name: 'Published docs', query: '{ docs { id } }' }] } }) }));
vi.mock('@/cms/api/cms-headless-collab-client', () => ({ cmsHeadlessCollab: { persisted: vi.fn(), query: vi.fn().mockResolvedValue({ data: { docs: [{ id: 1 }] } }) } }));
import GraphqlScreen from '../src/app/studio/[siteSlug]/graphql';
afterEach(cleanup);
describe('GraphQL playground', () => {
  it('runs edited queries and renders JSON results and saved queries', async () => {
    render(<GraphqlScreen />);
    fireEvent.change(screen.getByLabelText('GraphQL query'), { target: { value: '{ docs { id } }' } });
    fireEvent.click(screen.getByText('Run query'));
    await waitFor(() => expect((screen.getByLabelText('JSON result') as HTMLTextAreaElement).value).toContain('docs'));
    expect(screen.getAllByText('Published docs').length).toBeGreaterThan(0);
  });
});
