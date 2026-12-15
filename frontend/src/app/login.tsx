import { guardStudioScreen } from '@/components/site-build-guard';
import type { Metadata } from 'expo-router/server';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { AuthScreen } from '@/cms/studio/auth-screen';
import { FirstAdminForm } from '@/cms/studio/first-admin-form';
import { ForgotPasswordForm } from '@/cms/studio/forgot-password-form';
import { LoginForm } from '@/cms/studio/login-form';
import { cmsAuth, type AuthStatus } from '@/cms/api/cms-auth-client';

export function generateMetadata(): Metadata {
  return { title: 'Connexion — RealStackCMS' };
}

function LoginScreen() {
  const router = useRouter();
  const [status, setStatus] = useState<AuthStatus | null>(null);
  const [forgot, setForgot] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    cmsAuth.status(controller.signal).then(setStatus).catch(() => undefined);
    return () => controller.abort();
  }, []);

  const registrationOpen = status?.registrationOpen ?? false;
  const title = forgot ? 'Mot de passe oublié' : registrationOpen ? 'Créer le compte administrateur' : 'Connexion Studio';
  return <AuthScreen title={title}>
    {forgot ? <ForgotPasswordForm onBack={() => setForgot(false)} /> : registrationOpen ? (
      <FirstAdminForm bootstrapTokenRequired={status?.bootstrapTokenRequired} onCreated={() => router.replace('/studio')} />
    ) : <LoginForm oidcEnabled={status?.oidcConfigured ?? false} onLoggedIn={() => router.replace('/studio')}
      onForgotPassword={() => setForgot(true)} />}
  </AuthScreen>;
}

export default guardStudioScreen(LoginScreen);
