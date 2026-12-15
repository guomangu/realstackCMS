import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { FirstAdminForm } from '../src/cms/studio/first-admin-form';
import { ForgotPasswordForm } from '../src/cms/studio/forgot-password-form';
import { ResetPasswordForm } from '../src/cms/studio/reset-password-form';
import { AcceptInvitationForm } from '../src/cms/studio/accept-invitation-form';
import { consumeAuthLinkToken } from '../src/cms/studio/auth-link-token';
import { ClientApiError } from '../src/lib/api';

const auth = vi.hoisted(() => ({ register: vi.fn(), forgotPassword: vi.fn(), resetPassword: vi.fn() }));
vi.mock('../src/cms/api/cms-auth-client', () => ({ cmsAuth: auth }));

function fill(label: string, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
  window.history.replaceState({}, '', '/');
});

describe('onboarding and password recovery', () => {
  it('sends the bootstrap token only when provided', async () => {
    auth.register.mockResolvedValue({});
    const onCreated = vi.fn();
    render(<FirstAdminForm bootstrapTokenRequired onCreated={onCreated} />);
    fill('Nom affiché', 'Admin');
    fill('Email', 'admin@acme.io');
    fill('Mot de passe (8 caractères min.)', 'password123');
    fill('Jeton d’amorçage', ' bootstrap-value ');
    fireEvent.click(screen.getByRole('button', { name: 'Créer le compte administrateur' }));
    await waitFor(() => expect(onCreated).toHaveBeenCalledOnce());
    expect(auth.register).toHaveBeenCalledWith({ email: 'admin@acme.io', displayName: 'Admin', password: 'password123', bootstrapToken: 'bootstrap-value' });
  });

  it('consumes the fragment once and preserves the path and query', () => {
    window.history.replaceState({}, '', '/reset-password?lang=fr#token=synthetic-token');
    expect(consumeAuthLinkToken()).toBe('synthetic-token');
    expect(window.location.hash).toBe('');
    expect(window.location.pathname + window.location.search).toBe('/reset-password?lang=fr');
    expect(consumeAuthLinkToken()).toBe('');
  });

  it('confirms password requests without revealing whether the account exists', async () => {
    auth.forgotPassword.mockResolvedValue({ accepted: true });
    render(<ForgotPasswordForm onBack={vi.fn()} />);
    fill('Email', 'person@acme.io');
    fireEvent.click(screen.getByRole('button', { name: 'Envoyer le lien' }));
    await screen.findByText(/Si un compte correspond/);
    expect(auth.forgotPassword).toHaveBeenCalledWith('person@acme.io');
  });

  it('submits the reset token and matching passwords', async () => {
    auth.resetPassword.mockResolvedValue({ reset: true });
    render(<ResetPasswordForm token="reset-token" onBack={vi.fn()} />);
    fill('Nouveau mot de passe (8 caractères min.)', 'password123');
    fill('Confirmer le mot de passe', 'password123');
    fireEvent.click(screen.getByRole('button', { name: 'Réinitialiser le mot de passe' }));
    await screen.findByText(/Votre mot de passe a été modifié/);
    expect(auth.resetPassword).toHaveBeenCalledWith({ token: 'reset-token', password: 'password123' });
  });

  it('retains the invitation form on a rejected email and allows retry', async () => {
    auth.register.mockRejectedValueOnce(new ClientApiError(400, 'INVITATION_INVALID', 'Invitation invalide ou expirée.')).mockResolvedValueOnce({});
    render(<AcceptInvitationForm token="invite-token" onContinue={vi.fn()} onBack={vi.fn()} />);
    fill('Nom affiché', 'Editor');
    fill('Email de l’invitation', 'editor@acme.io');
    fill('Mot de passe (8 caractères min.)', 'password123');
    fill('Confirmer le mot de passe', 'password123');
    const submit = screen.getByRole('button', { name: 'Accepter l’invitation' });
    fireEvent.click(submit);
    await screen.findByRole('alert');
    fireEvent.click(submit);
    await screen.findByText('Votre compte a été créé.');
    expect(auth.register).toHaveBeenLastCalledWith({ email: 'editor@acme.io', displayName: 'Editor', password: 'password123', invitationToken: 'invite-token' });
  });
});
