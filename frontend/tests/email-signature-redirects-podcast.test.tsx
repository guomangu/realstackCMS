import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import Emails from '../src/app/studio/[siteSlug]/emails';
import Esign from '../src/app/studio/[siteSlug]/esign';
import Redirects from '../src/app/studio/[siteSlug]/redirects';
import Licenses from '../src/app/studio/[siteSlug]/licenses';
import Podcasts from '../src/app/studio/[siteSlug]/podcasts';
import { EsignPortalWidget } from '../src/cms/renderer/esign-portal-widget';
import { LicenseCheckerWidget } from '../src/cms/renderer/license-checker-widget';
import { PodcastPlayerWidget } from '../src/cms/renderer/podcast-player-widget';

vi.mock('../src/cms/api/cms-emails-client', () => ({
  listEmailCampaigns: vi.fn().mockResolvedValue({ items: [] }), createEmailCampaign: vi.fn(), sendEmailCampaign: vi.fn(),
}));
vi.mock('../src/cms/api/cms-esign-client', () => ({
  listAdminSignatureRequests: vi.fn().mockResolvedValue({ items: [] }), sendAdminSignatureReminder: vi.fn(), createPublicSignatureRequest: vi.fn(),
}));
vi.mock('../src/cms/api/cms-redirects-client', () => ({
  listAdminRedirects: vi.fn().mockResolvedValue({ items: [] }), createAdminRedirect: vi.fn(), deleteAdminRedirect: vi.fn(),
}));
vi.mock('../src/cms/api/cms-licenses-client', () => ({
  listAdminLicenses: vi.fn().mockResolvedValue({ items: [] }), createAdminLicense: vi.fn(), revokeAdminLicense: vi.fn(), verifyPublicLicense: vi.fn(),
}));
vi.mock('../src/cms/api/cms-podcasts-client', () => ({
  listAdminPodcastEpisodes: vi.fn().mockResolvedValue({ items: [], shows: [], episodes: [] }), listPublicPodcastEpisodes: vi.fn().mockResolvedValue({ shows: [] }),
  upsertAdminPodcastEpisode: vi.fn(), getPublicPodcastRssUrl: () => '/rss',
}));
vi.mock('expo-router', () => ({ useLocalSearchParams: () => ({ siteSlug: 'demo' }), useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }) }));
afterEach(cleanup);

describe('phase 82–86 screens and widgets', () => {
  it('renders all community widgets', async () => {
    render(<><EsignPortalWidget siteSlug="demo"/><LicenseCheckerWidget siteSlug="demo"/><PodcastPlayerWidget siteSlug="demo"/></>);
    expect(screen.getByTestId('esign-portal-widget')).toBeTruthy();
    expect(screen.getByTestId('license-checker-widget')).toBeTruthy();
    expect(screen.getByTestId('podcast-player-widget')).toBeTruthy();
    await act(async () => { await Promise.resolve(); });
  });
  it('waits for all Studio screen requests before teardown', async () => {
    render(<><Emails/><Esign/><Redirects/><Licenses/><Podcasts/></>);
    expect(screen.getAllByText('Aller au contenu principal').length).toBeGreaterThan(0);
    await waitFor(async () => {
      const email = await import('../src/cms/api/cms-emails-client');
      const esign = await import('../src/cms/api/cms-esign-client');
      const redirects = await import('../src/cms/api/cms-redirects-client');
      const licenses = await import('../src/cms/api/cms-licenses-client');
      const podcasts = await import('../src/cms/api/cms-podcasts-client');
      expect(email.listEmailCampaigns).toHaveBeenCalled();
      expect(esign.listAdminSignatureRequests).toHaveBeenCalled();
      expect(redirects.listAdminRedirects).toHaveBeenCalled();
      expect(licenses.listAdminLicenses).toHaveBeenCalled();
      expect(podcasts.listAdminPodcastEpisodes).toHaveBeenCalled();
    });
    await act(async () => { await Promise.resolve(); });
  });
});
