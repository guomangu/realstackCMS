import { useRef, useState } from 'react';
import { GlassSurface } from '@/components/glass-surface';
import { cmsAuth } from '@/cms/api/cms-auth-client';
import { ClientApiError } from '@/lib/api';
import { AuthFeedback, AuthLink, AuthSubmit } from './auth-form-controls';
import { FormField } from './form-field';

export function AcceptInvitationForm({ token, onContinue, onBack }: { token: string; onContinue: () => void; onBack: () => void }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submitting = useRef(false);
  const valid = Boolean(token && name.trim() && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) &&
    password.length >= 8 && password.length <= 256 && password === confirmation);

  const submit = async () => {
    if (!valid || submitting.current) return;
    submitting.current = true;
    setBusy(true);
    setError(null);
    try {
      await cmsAuth.register({ email: email.trim(), displayName: name.trim(), password, invitationToken: token });
      setPassword('');
      setConfirmation('');
      setDone(true);
    } catch (e) {
      setError(e instanceof ClientApiError ? e.message : 'La création du compte a échoué. Réessayez.');
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  };

  return <GlassSurface>
    {done ? <>
      <AuthFeedback success="Votre compte a été créé." />
      <AuthSubmit label="Accéder au Studio" busy={false} disabled={false} onPress={onContinue} />
    </> : <>
      <FormField label="Nom affiché" value={name} onChangeText={setName} />
      <FormField label="Email de l’invitation" value={email} onChangeText={setEmail} keyboardType="email-address" />
      <FormField label="Mot de passe (8 caractères min.)" value={password} onChangeText={setPassword} secureTextEntry />
      <FormField label="Confirmer le mot de passe" value={confirmation} onChangeText={setConfirmation} secureTextEntry
        error={confirmation && password !== confirmation ? 'Les mots de passe diffèrent.' : null} onSubmitEditing={() => void submit()} />
      <AuthSubmit label="Accepter l’invitation" busy={busy} disabled={!valid} onPress={() => void submit()} />
    </>}
    <AuthFeedback error={error} />
    {!done ? <AuthLink onPress={onBack}>Retour à la connexion</AuthLink> : null}
  </GlassSurface>;
}
