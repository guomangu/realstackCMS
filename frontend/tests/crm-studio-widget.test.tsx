import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { NewsletterSignupWidget } from '../src/cms/renderer/newsletter-signup-widget';
import CrmScreen from '../src/app/studio/[siteSlug]/crm';
vi.mock('../src/cms/api/cms-crm-client', () => ({ subscribeNewsletter: vi.fn(), listCrmContacts: vi.fn().mockResolvedValue({ items: [] }), listCampaigns: vi.fn().mockResolvedValue({ items: [] }), addCrmContact: vi.fn(), createCampaign: vi.fn(), sendCampaign: vi.fn() }));
vi.mock('expo-router', () => ({ useLocalSearchParams: () => ({ siteSlug: 'demo' }),useRouter:()=>({push:vi.fn(),replace:vi.fn(),back:vi.fn()}) }));
describe('CRM UI', () => {
 it('renders newsletter signup', () => { render(<NewsletterSignupWidget siteSlug="demo"/>); expect(screen.getByTestId('newsletter-signup-widget')).toBeTruthy(); });
 it('renders studio CRM screen', () => { render(<CrmScreen/>); expect(screen.getAllByText('Aller au contenu principal').length).toBeGreaterThan(0); });
});
