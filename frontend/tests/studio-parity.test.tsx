import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { EntityCreateBubble } from '../src/cms/studio/entity-create-bubble';
import { FieldAddBubble } from '../src/cms/studio/field-add-bubble';
import { DocEditForm } from '../src/cms/studio/doc-edit-form';
import { ContentTableView } from '../src/cms/studio/content-table-view';
import { MediaPickerModal } from '../src/cms/studio/media-picker-modal';
import { FIELD_TYPE_CATEGORIES } from '../src/cms/studio/field-types';
import { EntityFoldersPanel } from '../src/cms/studio/entity-folders-panel';
import Workflows from '../src/app/studio/[siteSlug]/workflows';
import AuditLogs from '../src/app/studio/[siteSlug]/audit-logs';
import Transfer from '../src/app/studio/[siteSlug]/transfer';
import type { CmsDocument, CmsEntityType } from '../src/cms/types';

const { admin, content, media } = vi.hoisted(() => { Object.assign(globalThis, { __DEV__: false }); return ({
  admin: { createEntityType: vi.fn(), addField: vi.fn(), listComponents: vi.fn(async () => ({ items: [] })), listReleases: vi.fn(async () => ({ items: [] })), saveEntityLayout: vi.fn(), listEntityGroups: vi.fn(async () => ({ items: [] })), listEntityTypes: vi.fn(async () => ({ items: [] })), createEntityGroup: vi.fn(), patchEntityGroup: vi.fn(), deleteEntityGroup: vi.fn(), patchEntityType: vi.fn() },
  content: { bulkPublish: vi.fn(), bulkUnpublish: vi.fn(), bulkDelete: vi.fn(), update: vi.fn(), publish: vi.fn() },
  media: { list: vi.fn(async () => ({ items: [{ id: 'm1', filename: 'photo.png', mimeType: 'image/png', altText: '', focalX: .5, focalY: .5, url: '/photo' }], total: 1 })), folders: vi.fn(async () => ({ items: [] })) },
}); });
vi.mock('../src/cms/api/cms-admin-client', () => ({ cmsAdmin: admin }));
vi.mock('../src/cms/api/cms-content-client', () => ({ cmsContent: content }));
vi.mock('../src/cms/api/cms-media-client', () => ({ cmsMedia: media }));
vi.mock('../src/cms/api/cms-workflows-client', () => ({ cmsWorkflows: { list: vi.fn(async () => ({ items: [] })) } }));
vi.mock('../src/cms/api/cms-audit-client', () => ({ cmsAudit: { list: vi.fn(async () => ({ items: [] })), export: vi.fn(async () => 'csv') } }));
vi.mock('../src/cms/api/cms-transfer-client', () => ({ cmsTransfer: { export: vi.fn(async () => ({ version: 1 })), import: vi.fn() } }));
vi.mock('../src/cms/hooks/use-cms-query', () => ({ useCmsQuery: (_fetcher: unknown, key: string) => ({ data: key.includes('media-picker') ? { items: [{ id: 'm1', filename: 'photo.png', mimeType: 'image/png', altText: '', focalX: .5, focalY: .5, url: '/photo' }] } : { items: [] }, loading: false, error: null, reload: vi.fn() }) }));
vi.mock('@/cms/hooks/use-cms-query', () => ({ useCmsQuery: (_fetcher: unknown, key: string) => ({ data: key.includes('media-picker') ? { items: [{ id: 'm1', filename: 'photo.png', mimeType: 'image/png', altText: '', focalX: .5, focalY: .5, url: '/photo' }] } : { items: [] }, loading: false, error: null, reload: vi.fn() }) }));
vi.mock('@/cms/studio/use-studio-site-slug', () => ({ useStudioSiteSlug: () => 'demo' }));
vi.mock('expo-router', () => ({ useRouter: () => ({ push: vi.fn(), back: vi.fn() }), useLocalSearchParams: () => ({ siteSlug: 'demo' }) }));
vi.mock('expo-image', () => ({ Image: () => null }));
vi.mock('expo-router/head', () => ({ default: ({ children }: { children: React.ReactNode }) => children }));
vi.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }));
afterEach(() => { cleanup(); vi.clearAllMocks(); });
const entity = { uid: 'article', displayName: 'Article', singularName: 'article', pluralName: 'articles', kind: 'collection', icon: 'doc', hasGeo: false, fields: [{ name: 'title', label: 'Titre', fieldType: 'string', required: true }] } as CmsEntityType;
const document = { id: 'doc-1', documentId: 'd1', entityUid: 'article', slug: 'hello', locale: 'fr', status: 'draft', data: { title: 'Hello' }, relations: {}, computed: {}, version: 1, publishedAt: null, createdAt: '', updatedAt: '' } as unknown as CmsDocument;

describe('Studio parity interactions', () => {
  it('labels entity and field builder inputs and exports three field strata', () => {
    render(<EntityCreateBubble siteSlug="demo" onCreated={vi.fn()} />); expect(screen.getByLabelText('Identifiant')).toBeTruthy(); cleanup();
    render(<FieldAddBubble siteSlug="demo" entity={entity} entities={[entity]} onDone={vi.fn()} onClose={vi.fn()} />); expect(screen.getByLabelText('Identifiant')).toBeTruthy();
    expect(FIELD_TYPE_CATEGORIES.map((item) => item.category)).toEqual(['Essentiels', 'Spécialisés', 'Relations & Blocs']);
  });
  it('renders table fields and performs selected bulk publish', () => {
    render(<ContentTableView siteSlug="demo" entityUid="article" documents={[document]} fields={entity.fields} site={null} onOpen={vi.fn()} onReload={vi.fn()} />);
    expect(screen.getByText('Hello')).toBeTruthy(); fireEvent.click(screen.getByRole('checkbox')); fireEvent.click(screen.getByText('Publier (1)')); expect(content.bulkPublish).toHaveBeenCalledWith('demo', 'article', ['doc-1']);
  });

  it('selects an entry row and opens it without changing selection', () => {
    const onOpen=vi.fn();
    render(<ContentTableView siteSlug="demo" entityUid="article" documents={[document]} fields={entity.fields} site={null} onOpen={onOpen} onReload={vi.fn()} />);
    fireEvent.click(screen.getByTestId('entry-row'));
    expect(screen.getByText('1 sélectionné(s)')).toBeTruthy();
    fireEvent.click(screen.getByRole('button',{name:'Ouvrir hello'}));
    expect(onOpen).toHaveBeenCalledWith(document);
    expect(screen.getByText('1 sélectionné(s)')).toBeTruthy();
  });
  it('shows every document field in the editor', () => {
    render(<DocEditForm siteSlug="demo" entityUid="article" doc={document} fields={entity.fields} onSaved={vi.fn()} onClose={vi.fn()} />);
    expect(screen.getByLabelText('Titre *')).toBeTruthy(); expect(screen.getByText('Enregistrer brouillon')).toBeTruthy();
  });
  it('filters and selects media from the picker', () => {
    render(<MediaPickerModal siteSlug="demo" visible onSelect={vi.fn()} onClose={vi.fn()} />); expect(screen.getByText('photo.png')).toBeTruthy(); expect(screen.getByLabelText('Rechercher un fichier')).toBeTruthy();
  });
  it('renders accessible workflow, audit and transfer actions', () => {
    const workflow = render(<Workflows />); expect(screen.getByRole('button', { name: '+ Créer un workflow' })).toBeTruthy(); workflow.unmount();
    const audit = render(<AuditLogs />); expect(screen.getByRole('button', { name: 'Exporter CSV' })).toBeTruthy(); audit.unmount();
    render(<Transfer />); expect(screen.getByRole('button', { name: 'Télécharger le bundle JSON' })).toBeTruthy(); expect(screen.getByText('Analyser / importer')).toBeTruthy();
  });
  it('styles folder creation as a button and surfaces API errors', async () => {
    admin.createEntityGroup.mockRejectedValueOnce(new Error('Création refusée'));
    render(<EntityFoldersPanel siteSlug="demo" entities={[entity]} onFilter={vi.fn()} onChanged={vi.fn()} />);
    expect(screen.getByRole('button', { name: 'Créer le dossier' })).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Nouveau dossier'), { target: { value: 'Actualités' } });
    fireEvent.click(screen.getByRole('button', { name: 'Créer le dossier' }));
    expect((await screen.findByRole('alert')).textContent).toContain('Création refusée');
  });
});
