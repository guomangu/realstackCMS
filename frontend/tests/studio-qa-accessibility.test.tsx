import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { FormField } from '../src/cms/studio/form-field';
import { ScreenShell } from '../src/cms/studio/screen-shell';
import { LoginForm } from '../src/cms/studio/login-form';
import { FirstAdminForm } from '../src/cms/studio/first-admin-form';
import { DocCreateBubble } from '../src/cms/studio/doc-create-bubble';
import { TemplateOptions } from '../src/cms/studio/template-options';

vi.mock('../src/cms/api/cms-content-client', () => ({ cmsContent: { create: vi.fn() } }));
const auth = vi.hoisted(() => ({ login: vi.fn(), register: vi.fn(), me: vi.fn().mockResolvedValue({ user: null }) }));
vi.mock('../src/cms/api/cms-auth-client', () => ({ cmsAuth: auth }));
vi.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }));
vi.mock('expo-router/head', () => ({ default: ({ children }: { children: React.ReactNode }) => children }));
vi.mock('expo-router', () => ({ useRouter: () => ({ push: vi.fn(), back: vi.fn() }) }));
vi.mock('../src/cms/studio/use-studio-site-slug', () => ({ useStudioSiteSlug: () => 'demo' }));
afterEach(() => { cleanup(); vi.clearAllMocks(); });

const entity = { uid: 'article', displayName: 'Article', fields: [
  { name: 'state', label: 'État', fieldType: 'enum', required: false, validationRules: { enumValues: ['draft', 'live'] } },
  { name: 'count', label: 'Compte', fieldType: 'integer', required: false },
  { name: 'contact', label: 'Contact', fieldType: 'email', required: false },
] } as never;

describe('Studio QA accessibility', () => {
  it('associates a visible label and input', () => {
    render(<FormField label="Email" value="" onChangeText={() => {}} />);
    expect(screen.getByText('Email').tagName.toLowerCase()).toBe('label');
    expect(screen.getByLabelText('Email')).toBeTruthy();
  });
  it('renders ScreenShell title as h1', () => {
    render(<ScreenShell title="Studio"><span>Contenu</span></ScreenShell>);
    expect(screen.getByRole('heading', { level: 1, name: 'Studio' })).toBeTruthy();
    expect(screen.getByRole('main')).toBeTruthy();
  });
  it('renders numbered template badges and text without raw emoji', () => {
    const { container } = render(<TemplateOptions templates={[{ id: 'a', name: 'Blog', hint: '' }, { id: 'b', name: 'Vitrine', hint: '' }, { id: 'c', name: 'Annuaire', hint: '' }]} disabled={false} busyId={null} onSelect={vi.fn()} />);
    for (const [number, name] of [['1', 'Blog'], ['2', 'Vitrine'], ['3', 'Annuaire']]) {
      expect(screen.getByText(number)).toBeTruthy();
      expect(screen.getByText(name)).toBeTruthy();
    }
    expect(container.textContent).not.toMatch(/[📝🏪📍]/u);
  });
  it('exposes permanent login and registration labels', () => {
    const { unmount } = render(<LoginForm oidcEnabled={false} onLoggedIn={() => {}} />);
    expect(screen.getByLabelText('Email')).toBeTruthy();
    expect(screen.getByLabelText('Mot de passe')).toBeTruthy();
    unmount();
    render(<FirstAdminForm onCreated={() => {}} />);
    expect(screen.getByLabelText('Nom affiché')).toBeTruthy();
    expect(screen.getByLabelText('Email')).toBeTruthy();
  });
  it('submits login from the button and Enter in either field', async () => {
    for (const submitBy of ['button', 'Email', 'Mot de passe'] as const) {
      auth.login.mockResolvedValueOnce({ user: { id: 'admin' } });
      const onLoggedIn = vi.fn();
      const { unmount } = render(<LoginForm oidcEnabled={false} onLoggedIn={onLoggedIn} />);
      fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'admin@example.test' } });
      fireEvent.change(screen.getByLabelText('Mot de passe'), { target: { value: 'secret' } });
      if (submitBy === 'button') fireEvent.click(screen.getByRole('button', { name: 'Se connecter' }));
      else fireEvent.keyDown(screen.getByLabelText(submitBy), { key: 'Enter', code: 'Enter', charCode: 13 });
      await waitFor(() => expect(auth.login).toHaveBeenLastCalledWith('admin@example.test', 'secret'));
      expect(onLoggedIn).toHaveBeenCalledTimes(1);
      unmount();
      vi.clearAllMocks();
    }
  });
  it('renders enum choices and integer/email fields', () => {
    render(<DocCreateBubble siteSlug="demo" entity={entity} onCreated={vi.fn()} onClose={vi.fn()} />);
    expect(screen.getByRole('button', { name: 'draft' })).toBeTruthy();
    expect(screen.getByLabelText('Compte')).toBeTruthy();
    expect(screen.getByLabelText('Contact')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'live' }));
  });
});
