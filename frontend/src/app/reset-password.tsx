import { guardStudioScreen } from '@/components/site-build-guard';
import { useRouter } from 'expo-router';
import type { Metadata } from 'expo-router/server';
import { ThemedText } from '@/components/themed-text';
import { AuthLinkUnavailable } from '@/cms/studio/auth-form-controls';
import { useAuthLinkToken } from '@/cms/studio/auth-link-token';
import { AuthScreen } from '@/cms/studio/auth-screen';
import { ResetPasswordForm } from '@/cms/studio/reset-password-form';

export function generateMetadata(): Metadata { return { title: 'Réinitialiser le mot de passe — RealStackCMS' }; }

function ResetPasswordScreen() {
  const router = useRouter();
  const token = useAuthLinkToken();
  const back = () => router.replace('/login');
  return <AuthScreen title="Réinitialiser le mot de passe">
    {token === null ? <ThemedText accessibilityLiveRegion="polite">Lecture du lien…</ThemedText> : token ?
      <ResetPasswordForm token={token} onBack={back} /> :
      <AuthLinkUnavailable message="Ce lien de réinitialisation est absent ou invalide. Demandez un nouveau lien depuis la connexion." onBack={back} />}
  </AuthScreen>;
}

export default guardStudioScreen(ResetPasswordScreen);
