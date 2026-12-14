import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Text } from 'react-native';
import { EntryDetailsPane } from '../src/cms/studio/entry-details-pane';
import { MatrixFieldEditor } from '../src/cms/studio/matrix-field-editor';
import { SlideOutDrawer } from '../src/cms/studio/slide-out-drawer';
vi.mock('expo-router', () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }), usePathname: () => '/studio/demo/dashboard' }));
vi.mock('../src/cms/api/cms-admin-client', () => ({ cmsAdmin: { listEntityTypes: vi.fn().mockResolvedValue({ items: [] }), listSites: vi.fn().mockResolvedValue({ items: [] }) } }));
vi.mock('../src/cms/api/cms-craft-client', () => ({ cmsCraft: { listViews: vi.fn().mockResolvedValue({ items: [] }) } }));
vi.mock('../src/cms/api/cms-auth-client', () => ({ cmsAuth: { me: vi.fn().mockResolvedValue({ user: null }) } }));
vi.mock('../src/cms/api/cms-headless-collab-client', () => ({ cmsHeadlessCollab: { unreadMentions: vi.fn().mockResolvedValue({ items: [] }) } }));
import { CraftSidebar } from '../src/cms/studio/craft-sidebar';
import { FIELD_TYPE_LIST } from '../src/cms/studio/field-types';
afterEach(cleanup);
const noop = () => {};
describe('Craft 5 deep polish', () => {
  it('offers the matrix field type used by the block card editor', () => {
    expect(FIELD_TYPE_LIST.some((field) => field.type === 'matrix')).toBe(true);
  });
  it('renders the two-column entry details controls', () => {
    render(<EntryDetailsPane status="Brouillon" slug="entry" busy={false} onStatus={noop} onSave={noop} onDraft={noop} onPreview={noop}/>);
    expect(screen.getByTestId('entry-details-pane')).toBeTruthy();
    expect(screen.getByText('Date de publication')).toBeTruthy();
  });
  it('switches Matrix from Blocs to Cartes and Index', () => {
    render(<MatrixFieldEditor value={[{ id: 'a', type: 'heading_text', enabled: true, content: 'Hello' }]} onChange={noop}/>);
    const blocs = screen.getByRole('button', { name: 'Blocs' }), cartes = screen.getByRole('button', { name: 'Cartes' });
    expect(blocs.getAttribute('aria-pressed')).toBe('true'); expect(cartes.getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(cartes); expect(screen.getByText('Hello')).toBeTruthy();
    expect(blocs.getAttribute('aria-pressed')).toBe('false'); expect(cartes.getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(screen.getByRole('button', { name: 'Index' })); expect(screen.getByPlaceholderText('Search blocks')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Index' }).getAttribute('aria-pressed')).toBe('true');
  });
  it('shows clickable nested drawer breadcrumbs', () => {
    const select = vi.fn(); render(<SlideOutDrawer visible title="Élément" onClose={noop} breadcrumbs={['Entrée', 'Bloc', 'Élément']} onBreadcrumb={select}><Text>Nested</Text></SlideOutDrawer>);
    fireEvent.click(screen.getByLabelText('Bloc')); expect(select).toHaveBeenCalledWith(1);
    expect(screen.getByLabelText('Entrée')).toBeTruthy(); expect(screen.getByLabelText('Élément')).toBeTruthy();
  });
  it('collapses the sidebar rail', async () => {
    render(<CraftSidebar slug="demo"/>);
    const toggle=screen.getByLabelText('Toggle sidebar width'); fireEvent.click(toggle);
    await waitFor(()=>expect(screen.getByText('→')).toBeTruthy());
  });
});
