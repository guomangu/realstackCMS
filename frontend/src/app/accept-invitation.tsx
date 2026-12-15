import { guardStudioScreen } from '@/components/site-build-guard';
import { useRouter } from 'expo-router';
import type { Metadata } from 'expo-router/server';
import { ThemedText } from '@/components/themed-text';
import { AcceptInvitationForm } from '@/cms/studio/accept-invitation-form';
import { AuthLinkUnavailable } from '@/cms/studio/auth-form-controls';
import { useAuthLinkToken } from '@/cms/studio/auth-link-token';
import { AuthScreen } from '@/cms/studio/auth-screen';

export function generateMetadata(): Metadata { return { title: 'Accepter une invitation — RealStackCMS' }; }

function AcceptInvitationScreen() {
  const router = useRouter();
  const token = useAuthLinkToken();
  const back = () => router.replace('/login');
  return <AuthScreen title="Accepter une invitation">
    {token === null ? <ThemedText accessibilityLiveRegion="polite">Lecture du lien…</ThemedText> : token ?
      <AcceptInvitationForm token={token} onBack={back} onContinue={() => router.replace('/studio')} /> :
      <AuthLinkUnavailable message="Ce lien d’invitation est absent ou invalide. Demandez une nouvelle invitation." onBack={back} />}
  </AuthScreen>;
}

export default guardStudioScreen(AcceptInvitationScreen);
