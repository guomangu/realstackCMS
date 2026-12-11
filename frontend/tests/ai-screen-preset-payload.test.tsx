import React from 'react'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

const compile = vi.hoisted(() => vi.fn().mockResolvedValue({ compiled: true }))
vi.mock('@/cms/api/cms-ai-client', () => ({ cmsAi: { compileSitePreset: compile, capabilities: vi.fn(), llms: vi.fn().mockResolvedValue(''), auditLinks: vi.fn(), applyBlueprint: vi.fn(), exportSite: vi.fn(), mcp: vi.fn(), listSnapshots: vi.fn(), rollback: vi.fn(), diffSnapshot: vi.fn(), openapi: vi.fn() } }))
vi.mock('@/cms/studio/use-studio-site-slug', () => ({ useStudioSiteSlug: () => 'demo' }))
vi.mock('@/cms/hooks/use-cms-query', () => ({ useCmsQuery: () => ({ data: null }) }))
vi.mock('@/hooks/use-theme', () => ({ useTheme: () => ({ accent: '#123456' }) }))
vi.mock('@/cms/studio/screen-shell', () => ({ ScreenShell: ({ children }: { children: React.ReactNode }) => <>{children}</> }))
vi.mock('@/components/glass-surface', () => ({ GlassSurface: ({ children }: { children: React.ReactNode }) => <div>{children}</div> }))
vi.mock('@/components/themed-text', () => ({ ThemedText: ({ children }: { children: React.ReactNode }) => <span>{children}</span> }))
vi.mock('@/cms/studio/studio-btn', () => ({ StudioBtn: ({ children, onPress }: { children: React.ReactNode; onPress?: () => void }) => <button onClick={onPress}>{children}</button> }))
vi.mock('@/cms/studio/snapshot-list', () => ({ SnapshotList: () => null }))
vi.mock('@/cms/studio/token-create-panel', () => ({ TokenCreatePanel: () => null }))

import AiScreen from '../src/app/studio/[siteSlug]/ai'

afterEach(() => { cleanup(); vi.clearAllMocks() })
describe('AI screen preset payload', () => {
  it('sends a supported blog preset when previewing the starter site', async () => {
    render(<AiScreen />)
    fireEvent.click(screen.getByText('Prévisualiser'))
    await waitFor(() => expect(compile).toHaveBeenCalledWith({ preset: 'blog', slug: 'demo', name: 'Nouveau site IA', brandColor: '#123456', locales: ['fr'], seedCount: 3, dryRun: true }))
  })
})
