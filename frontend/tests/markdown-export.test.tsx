import React, { type ReactNode } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { vi, describe, it, expect } from 'vitest';
import { cmsCommunity } from '@/cms/api/cms-community-client';
import { API_BASE_URL } from '@/cms/api/client-base';
import { MarkdownExportWidget } from '@/cms/renderer/markdown-export-widget';

vi.mock('@/components/themed-text', () => ({ ThemedText: (p: { children: ReactNode }) => <span>{p.children}</span> }));
vi.mock('@/cms/studio/studio-btn', () => ({ StudioBtn: (p: { children: ReactNode; testID?: string; disabled?: boolean; onPress?: () => void }) => <button data-testid={p.testID} disabled={p.disabled} onClick={p.onPress}>{p.children}</button> }));

describe('markdown export widget', () => {
 it('builds the encoded URL and triggers an export on click', () => {
  expect(cmsCommunity.markdownUrl('my site', 'wiki page', 'hello world')).toBe('/api/v1/render/my%20site/markdown/wiki%20page/hello%20world');
  const open = vi.spyOn(window, 'open').mockImplementation(() => null);
  render(<MarkdownExportWidget siteSlug="demo" entityUid="wiki-page" slug="guide" />);
  expect(screen.getByTestId('markdown-export-widget').textContent).toContain('Exporter en Markdown (.md)');
  fireEvent.click(screen.getByTestId('markdown-export-widget'));
  expect(open).toHaveBeenCalledWith(`${API_BASE_URL.replace(/\/$/, '')}/api/v1/render/demo/markdown/wiki-page/guide`, '_blank', 'noopener,noreferrer');
  open.mockRestore();
 });
});
