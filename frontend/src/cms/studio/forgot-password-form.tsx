import { useRef, useState } from 'react';
import { GlassSurface } from '@/components/glass-surface';
import { ThemedText } from '@/components/themed-text';
import { cmsAuth } from '@/cms/api/cms-auth-client';
import { ClientApiError } from '@/lib/api';
import { AuthFeedback, AuthLink, AuthSubmit } from './auth-form-controls';
import { FormField } from './form-field';

export function ForgotPasswordForm({ onBack }: { onBack: () => void }) {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submitting = useRef(false);
  const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

  const submit = async () => {
    if (!valid || submitting.current) return;
    submitting.current = true;
    setBusy(true);
    setError(null);
    try {
      const result = await cmsAuth.forgotPassword(email.trim());
      if (!result.accepted) throw new Error('Request rejected');
      setSent(true);
    } catch (e) {
      setError(e instanceof ClientApiError ? e.message : 'La demande n’a pas pu être envoyée. Réessayez.');
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  };

  return <GlassSurface>
    {sent ? <AuthFeedback success="Si un compte correspond à cette adresse, un lien de réinitialisation lui sera envoyé." /> : <>
      <ThemedText>Indiquez l’adresse e-mail associée à votre compte.</ThemedText>
      <FormField label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" onSubmitEditing={() => void submit()} />
      <AuthSubmit label="Envoyer le lien" busy={busy} disabled={!valid} onPress={() => void submit()} />
    </>}
    <AuthFeedback error={error} />
    <AuthLink onPress={onBack}>Retour à la connexion</AuthLink>
  </GlassSurface>;
}
