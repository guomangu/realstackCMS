import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import { LeaderboardWidget } from '../src/cms/renderer/leaderboard-widget';
import { QaForumWidget } from '../src/cms/renderer/qa-forum-widget';
import { FundraiserCardWidget } from '../src/cms/renderer/fundraiser-card-widget';
import Gamification from '../src/app/studio/[siteSlug]/gamification';
import Qa from '../src/app/studio/[siteSlug]/qa';
import Fundraisers from '../src/app/studio/[siteSlug]/fundraisers';

vi.mock('../src/cms/api/cms-gamification-client', () => ({
  getPublicLeaderboard: vi.fn().mockResolvedValue({ items: [] }), getPublicBadges: vi.fn(),
  listAdminBadges: vi.fn().mockResolvedValue({ items: [] }), upsertAdminBadge: vi.fn(),
}));
vi.mock('../src/cms/api/cms-qa-client', () => ({
  listPublicQuestions: vi.fn().mockResolvedValue({ items: [] }), askPublicQuestion: vi.fn(),
  answerPublicQuestion: vi.fn(), listAdminQuestions: vi.fn().mockResolvedValue({ items: [] }),
  moderateAdminQuestion: vi.fn(),
}));
vi.mock('../src/cms/api/cms-fundraisers-client', () => ({
  listPublicFundraisers: vi.fn().mockResolvedValue({ items: [] }), pledgePublicFundraiser: vi.fn(),
  listAdminFundraisers: vi.fn().mockResolvedValue({ items: [] }), upsertAdminFundraiser: vi.fn(),
}));
vi.mock('expo-router', () => ({ useLocalSearchParams: () => ({ siteSlug: 'demo' }),useRouter:()=>({push:vi.fn(),replace:vi.fn(),back:vi.fn()}) }));
afterEach(cleanup);

describe('community campaigns', () => {
  it('renders widgets and settles their requests before teardown', async () => {
    render(<><LeaderboardWidget siteSlug="demo"/><QaForumWidget siteSlug="demo"/><FundraiserCardWidget siteSlug="demo"/></>);
    expect(screen.getByTestId('leaderboard-widget')).toBeTruthy();
    expect(screen.getByTestId('fundraiser-card-widget')).toBeTruthy();
    await waitFor(async () => {
      const gamification = await import('../src/cms/api/cms-gamification-client');
      const qa = await import('../src/cms/api/cms-qa-client');
      const fundraisers = await import('../src/cms/api/cms-fundraisers-client');
      expect(gamification.getPublicLeaderboard).toHaveBeenCalled();
      expect(qa.listPublicQuestions).toHaveBeenCalled();
      expect(fundraisers.listPublicFundraisers).toHaveBeenCalled();
    });
    await act(async () => { await Promise.resolve(); });
  });
  it('renders dashboards and settles their requests before teardown', async () => {
    render(<><Gamification/><Qa/><Fundraisers/></>);
    expect(screen.getAllByText('Aller au contenu principal').length).toBeGreaterThan(0);
    await waitFor(async () => {
      const gamification = await import('../src/cms/api/cms-gamification-client');
      const qa = await import('../src/cms/api/cms-qa-client');
      const fundraisers = await import('../src/cms/api/cms-fundraisers-client');
      expect(gamification.listAdminBadges).toHaveBeenCalled();
      expect(qa.listAdminQuestions).toHaveBeenCalled();
      expect(fundraisers.listAdminFundraisers).toHaveBeenCalled();
    });
    await act(async () => { await Promise.resolve(); });
  });
});
