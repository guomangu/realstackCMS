import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ProductCatalogWidget } from '../src/cms/renderer/product-catalog-widget';
import CommerceScreen from '../src/app/studio/[siteSlug]/commerce';
vi.mock('../src/cms/api/cms-commerce-client', () => ({ listPublicProducts: vi.fn().mockResolvedValue({ items: [] }), checkoutPublicCart: vi.fn(), mutatePublicCart: vi.fn(), listAdminProducts: vi.fn().mockResolvedValue({ items: [] }), listAdminOrders: vi.fn().mockResolvedValue({ items: [] }), upsertAdminProduct: vi.fn(), createAdminCoupon: vi.fn(), updateAdminOrderStatus: vi.fn() }));
vi.mock('expo-router', () => ({ useLocalSearchParams: () => ({ siteSlug: 'demo' }),useRouter:()=>({push:vi.fn(),replace:vi.fn(),back:vi.fn()}) }));
describe('commerce UI', () => {
 it('renders the product catalog', () => { render(<ProductCatalogWidget siteSlug="demo"/>); expect(screen.getByTestId('product-catalog-widget')).toBeTruthy(); });
 it('renders studio commerce', () => { render(<CommerceScreen/>); expect(screen.getAllByText('Aller au contenu principal').length).toBeGreaterThan(0); });
});
