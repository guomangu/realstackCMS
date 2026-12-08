import { describe,expect,it,vi } from 'vitest';
import { render,screen } from '@testing-library/react';
import { FederatedFeedWidget } from '../src/cms/renderer/federated-feed-widget';
import ConnectorsScreen from '../src/app/studio/[siteSlug]/connectors';
import AutomationsScreen from '../src/app/studio/[siteSlug]/automations';
vi.mock('../src/cms/api/cms-connectors-client',()=>({listPublicFederatedFeed:vi.fn().mockResolvedValue({items:[]}),listAdminConnectors:vi.fn().mockResolvedValue({items:[]}),listAdminImportRuns:vi.fn().mockResolvedValue({items:[]}),upsertAdminConnector:vi.fn(),runAdminConnector:vi.fn()}));
vi.mock('../src/cms/api/cms-automations-client',()=>({listAdminAutomations:vi.fn().mockResolvedValue({items:[]}),listAdminAutomationLogs:vi.fn().mockResolvedValue({items:[]}),upsertAdminAutomation:vi.fn(),toggleAdminAutomation:vi.fn(),triggerAdminAutomationTest:vi.fn()}));
vi.mock('expo-router',()=>({useLocalSearchParams:()=>({siteSlug:'demo'}),useRouter:()=>({push:vi.fn(),replace:vi.fn(),back:vi.fn()})}));
describe('connectors and automations',()=>{it('renders federated feed',()=>{render(<FederatedFeedWidget siteSlug="demo"/>);expect(screen.getByTestId('federated-feed-widget')).toBeTruthy();});it('renders connector studio',()=>{render(<ConnectorsScreen/>);expect(screen.getAllByText('Aller au contenu principal').length).toBeGreaterThan(0);});it('renders automation studio',()=>{render(<AutomationsScreen/>);expect(screen.getAllByText('Aller au contenu principal').length).toBeGreaterThan(0);});});
