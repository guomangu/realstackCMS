import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { PopularPagesWidget } from '../src/cms/renderer/popular-pages-widget';
import AnalyticsScreen from '../src/app/studio/[siteSlug]/analytics';
vi.mock('../src/cms/api/cms-analytics-client', () => ({ getPublicPopularPages: vi.fn().mockResolvedValue({ items: [] }), getAdminAnalyticsSummary: vi.fn().mockResolvedValue({ views: 10, visitors: 4, events: 2, buckets: [] }), exportAdminAnalyticsUrl: () => '#' }));
vi.mock('expo-router', () => ({ useLocalSearchParams: () => ({ siteSlug: 'demo' }), useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }) }));
describe('analytics UI', () => {
 it('renders the popular pages widget', () => { render(<PopularPagesWidget siteSlug="demo"/>); expect(screen.getByTestId('popular-pages-widget')).toBeTruthy(); });
 it('renders studio analytics', async () => { render(<AnalyticsScreen/>); expect(await screen.findByText('Aller au contenu principal')).toBeTruthy(); });
});
